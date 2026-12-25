"use server";

import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireProfile } from "@/lib/auth/session";
import { createPayment, isGeniusPayConfigured } from "@/lib/payments/geniuspay";
import { paymentMode, PREMIUM_PRICE, reusablePending } from "@/lib/payments/premium";
import { syncPayment } from "@/lib/payments/sync";
import { SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

export type CheckoutResult = {
  ok: false;
  reason: "unavailable" | "already" | "in_progress" | "too_many" | "error";
};

/** Paiements commencés par heure et par compte, au-delà on demande d'attendre (anti-abus). */
const MAX_CHECKOUTS_PER_HOUR = 5;

/** Code Postgres d'une violation d'unicité (ici : un paiement est déjà en attente). */
const UNIQUE_VIOLATION = "23505";

/**
 * Origine du site pour les URL de retour. En production, on n'accepte jamais un en-tête
 * Host arbitraire : on utilise SITE_URL (ou le domaine officiel / aperçu Vercel).
 */
async function siteOrigin(): Promise<string> {
  if (process.env.NODE_ENV === "production") {
    const h = await headers();
    const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
    const siteHost = new URL(SITE_URL).host;
    if (host === siteHost || /^[a-z0-9-]+\.vercel\.app$/i.test(host)) {
      return `https://${host}`;
    }
    return SITE_URL;
  }
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  if (!host) return SITE_URL;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Commence l'achat de Hopi Premium (paiement unique) puis renvoie vers la page de paiement
 * GeniusPay (mobile money ou carte). Le Premium n'est activé qu'après vérification du statut
 * auprès de GeniusPay (voir /upgrade/retour et le webhook).
 *
 * Idempotent : au plus un paiement en attente par compte (index unique en base). S'il en existe
 * déjà un, on relit son statut : payé → Premium activé ; toujours en attente → on renvoie vers
 * SA page de paiement au lieu d'en créer une seconde ; échoué ou expiré → on en crée un nouveau.
 */
export async function startCheckout(): Promise<CheckoutResult> {
  if (!isGeniusPayConfigured()) return { ok: false, reason: "unavailable" };

  let target: string;
  try {
    const profile = await requireProfile();
    if (profile.plan === "premium") return { ok: false, reason: "already" };
    const admin = createAdminClient();

    const { data: pending, error: pendingError } = await admin
      .from("payments")
      .select("id, reference, amount, status, checkout_url, environment, created_at")
      .eq("user_id", profile.id)
      .eq("status", "pending")
      .maybeSingle();
    if (pendingError) throw new Error(pendingError.message);

    if (pending) {
      const currentMode = paymentMode(process.env.GENIUSPAY_API_KEY);
      const wrongEnv = Boolean(pending.environment) && pending.environment !== currentMode;
      const decision = wrongEnv ? "expire" : reusablePending(pending, new Date());
      if (decision === "wait") return { ok: false, reason: "in_progress" };
      if (decision === "check") {
        const outcome = await syncPayment(pending);
        if (outcome === "completed") return redirect(`/upgrade/retour?paiement=${pending.id}`);
        if (outcome === "pending" && pending.checkout_url) return redirect(pending.checkout_url);
      }
      // Paiement échoué (déjà marqué par syncPayment), expiré ou d'un autre mode (ex. sandbox) :
      // on le clôt et on en crée un nouveau dans le mode actuel.
      await admin
        .from("payments")
        .update({ status: "failed" })
        .eq("id", pending.id)
        .eq("status", "pending");
    }

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await admin
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .gte("created_at", since);
    if (countError) throw new Error(countError.message);
    if ((count ?? 0) >= MAX_CHECKOUTS_PER_HOUR) return { ok: false, reason: "too_many" };

    const { data: payment, error } = await admin
      .from("payments")
      .insert({ user_id: profile.id, amount: PREMIUM_PRICE })
      .select("id")
      .single();
    // Un autre clic vient de créer le paiement en attente : on ne crée pas de doublon.
    if (error?.code === UNIQUE_VIOLATION) return { ok: false, reason: "in_progress" };
    if (error) throw new Error(error.message);

    try {
      const returnUrl = `${await siteOrigin()}/upgrade/retour?paiement=${payment.id}`;
      const created = await createPayment({
        amount: PREMIUM_PRICE,
        description: "Hopi Premium — accès à vie aux cours avancés",
        // Togo : la page de paiement propose les opérateurs locaux (Moov…).
        customer: { name: profile.display_name, country: "TG" },
        successUrl: returnUrl,
        errorUrl: returnUrl,
        metadata: { payment_id: payment.id },
      });
      const { error: updateError } = await admin
        .from("payments")
        .update({
          reference: created.reference,
          checkout_url: created.redirectUrl,
          environment: created.environment,
        })
        .eq("id", payment.id);
      if (updateError) throw new Error(updateError.message);
      target = created.redirectUrl;
    } catch (err) {
      // Création refusée par GeniusPay : ce paiement ne doit pas bloquer les essais suivants.
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
      throw err;
    }
  } catch (error) {
    // redirect() fonctionne en levant une exception : la laisser passer.
    unstable_rethrow(error);
    console.error("Paiement Premium :", error);
    return { ok: false, reason: "error" };
  }
  redirect(target);
}
