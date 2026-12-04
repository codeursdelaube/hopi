import { NextResponse, type NextRequest } from "next/server";
import { verifyWebhookSignature } from "@/lib/payments/premium";
import { syncPayment } from "@/lib/payments/sync";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Webhook GeniusPay (événements payment.*) : débloque le Premium même si l'utilisateur a fermé
 * son navigateur avant la page de retour.
 *
 * - Signature HMAC obligatoire (secret `whsec_…` dans GENIUSPAY_WEBHOOK_SECRET), sinon 401.
 * - Le contenu du webhook ne sert qu'à trouver la référence : le statut est relu auprès de
 *   l'API GeniusPay avant toute activation (voir syncPayment).
 */
export async function POST(request: NextRequest) {
  const secret = process.env.GENIUSPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 503 });
  }

  const rawBody = await request.text();
  const valid = verifyWebhookSignature({
    rawBody,
    signature: request.headers.get("x-webhook-signature"),
    timestamp: request.headers.get("x-webhook-timestamp"),
    secret,
  });
  if (!valid) return NextResponse.json({ error: "Signature invalide" }, { status: 401 });

  let reference: unknown;
  try {
    reference = (JSON.parse(rawBody) as { data?: { reference?: unknown } }).data?.reference;
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }
  // Événements sans paiement (webhook.test, cashout.*) : rien à faire.
  if (typeof reference !== "string" || !reference) return NextResponse.json({ ignored: true });

  const { data: payment, error } = await createAdminClient()
    .from("payments")
    .select("reference, amount, status")
    .eq("reference", reference)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!payment) return NextResponse.json({ ignored: true });

  try {
    return NextResponse.json({ outcome: await syncPayment(payment) });
  } catch (err) {
    console.error("Webhook GeniusPay :", err);
    // 500 : GeniusPay pourra renvoyer l'événement plus tard.
    return NextResponse.json({ error: "Vérification impossible" }, { status: 500 });
  }
}
