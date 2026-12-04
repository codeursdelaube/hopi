import "server-only";
import { getPayment } from "@/lib/payments/geniuspay";
import { paymentOutcome, type PaymentOutcome } from "@/lib/payments/premium";
import { createAdminClient } from "@/lib/supabase/admin";

type PaymentRow = { reference: string | null; amount: number; status: string };

/**
 * Relit le statut d'un paiement chez GeniusPay et l'applique : Premium activé (une seule fois)
 * s'il est payé, paiement marqué échoué s'il a échoué. Appelée par la page de retour et par le
 * webhook ; on ne se fie jamais à l'URL de retour ni au contenu du webhook pour activer.
 */
export async function syncPayment(payment: PaymentRow): Promise<PaymentOutcome> {
  if (payment.status === "completed") return "completed";
  if (!payment.reference) return "failed";

  const remote = await getPayment(payment.reference);
  let outcome = paymentOutcome(remote.status);
  // Un montant ou une devise qui ne correspondent pas à l'achat n'activent rien.
  if (
    outcome === "completed" &&
    (remote.amount !== payment.amount || (remote.currency ?? "XOF") !== "XOF")
  ) {
    outcome = "failed";
  }

  const admin = createAdminClient();
  if (outcome === "completed") {
    const { error } = await admin.rpc("complete_payment", { p_reference: payment.reference });
    if (error) throw new Error(`Activation du Premium : ${error.message}`);
  } else if (outcome === "failed") {
    const { error } = await admin
      .from("payments")
      .update({ status: "failed" })
      .eq("reference", payment.reference)
      .eq("status", "pending");
    if (error) throw new Error(`Mise à jour du paiement : ${error.message}`);
  }
  return outcome;
}
