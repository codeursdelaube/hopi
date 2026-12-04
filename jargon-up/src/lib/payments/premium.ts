import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Hopi Premium : un paiement unique, en francs CFA, qui débloque à vie les cours payants
 * (voir `premiumUnitIds` dans src/lib/learn/path.ts) de toutes les filières.
 */
export const PREMIUM_PRICE = 2500;

export type PaymentOutcome = "completed" | "failed" | "pending";

export type PaymentMode = "live" | "sandbox";

/**
 * Mode GeniusPay déduit de la clé API : une clé de production contient `_live_`
 * (sk_live_…, gp_live_…), tout le reste est traité comme sandbox.
 */
export function paymentMode(apiKey: string | undefined): PaymentMode {
  return apiKey && apiKey.includes("_live_") ? "live" : "sandbox";
}

/**
 * Traduit un statut GeniusPay. Seul un paiement réussi active le Premium ; un statut inconnu
 * ou absent reste « en attente » (on revérifiera), jamais « payé ».
 */
export function paymentOutcome(status: string | null | undefined): PaymentOutcome {
  switch (status) {
    case "completed":
    case "success":
      return "completed";
    case "failed":
    case "cancelled":
    case "canceled":
    case "expired":
    case "refunded":
      return "failed";
    default:
      return "pending";
  }
}

/** Écart maximal accepté entre l'horodatage d'un webhook et l'heure du serveur. */
export const WEBHOOK_TOLERANCE_SECONDS = 300;

/**
 * Vérifie la signature d'un webhook GeniusPay : HMAC-SHA256 de `timestamp + "." + corps brut`,
 * avec le secret `whsec_…`, en hexadécimal. Refuse aussi les horodatages trop anciens (rejeu).
 */
export function verifyWebhookSignature(input: {
  rawBody: string;
  signature: string | null;
  timestamp: string | null;
  secret: string;
  now?: Date;
}): boolean {
  const { rawBody, signature, timestamp, secret } = input;
  if (!signature || !timestamp || !/^\d+$/.test(timestamp)) return false;
  const nowSeconds = Math.floor((input.now ?? new Date()).getTime() / 1000);
  if (Math.abs(nowSeconds - Number(timestamp)) > WEBHOOK_TOLERANCE_SECONDS) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const given = signature
    .trim()
    .replace(/^sha256=/, "")
    .toLowerCase();
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(given, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Une page de paiement GeniusPay expire après 24 h ; on arrête de la proposer un peu avant. */
export const CHECKOUT_REUSE_HOURS = 23;

/** Délai laissé à un clic en cours pour créer son paiement chez GeniusPay. */
export const CREATION_GRACE_SECONDS = 120;

/**
 * Que faire d'un paiement encore « en attente » quand l'utilisateur relance l'achat ?
 * - `wait`   : il vient d'être créé et n'a pas encore de référence (un autre clic s'en occupe) ;
 * - `check`  : relire son statut et, s'il attend toujours, renvoyer vers SA page de paiement ;
 * - `expire` : trop ancien (ou création interrompue) : on le clôt et on en crée un nouveau.
 */
export function reusablePending(
  payment: { reference: string | null; checkout_url: string | null; created_at: string },
  now: Date,
): "wait" | "check" | "expire" {
  const ageSeconds = (now.getTime() - new Date(payment.created_at).getTime()) / 1000;
  if (!payment.reference) return ageSeconds < CREATION_GRACE_SECONDS ? "wait" : "expire";
  if (ageSeconds > CHECKOUT_REUSE_HOURS * 3600) return "expire";
  return "check";
}
