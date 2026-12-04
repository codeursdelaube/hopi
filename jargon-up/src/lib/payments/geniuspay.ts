import "server-only";
import { z } from "zod";

/**
 * Client minimal de l'API marchand GeniusPay (https://geniuspay.ci/docs/api).
 * Les clés (sandbox ou live, selon leur préfixe) restent côté serveur :
 * GENIUSPAY_API_KEY → en-tête X-API-Key, GENIUSPAY_API_SECRET → en-tête X-API-Secret.
 */
const BASE_URL = "https://geniuspay.ci/api/v1/merchant";

function headers() {
  const keys = z
    .object({
      GENIUSPAY_API_KEY: z.string({ error: "GENIUSPAY_API_KEY manquante" }).min(1),
      GENIUSPAY_API_SECRET: z.string({ error: "GENIUSPAY_API_SECRET manquante" }).min(1),
    })
    .parse({
      GENIUSPAY_API_KEY: process.env.GENIUSPAY_API_KEY,
      GENIUSPAY_API_SECRET: process.env.GENIUSPAY_API_SECRET,
    });
  return {
    "X-API-Key": keys.GENIUSPAY_API_KEY,
    "X-API-Secret": keys.GENIUSPAY_API_SECRET,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

/** Le paiement est-il configuré ? Sans clés, la page Premium n'affiche pas les boutons d'achat. */
export function isGeniusPayConfigured(): boolean {
  return Boolean(process.env.GENIUSPAY_API_KEY && process.env.GENIUSPAY_API_SECRET);
}

async function call(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: headers(),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (body as { error?: { message?: string }; message?: string } | null)?.error?.message ??
      (body as { message?: string } | null)?.message ??
      response.statusText;
    throw new Error(`GeniusPay ${response.status} : ${message}`);
  }
  return body;
}

const createdSchema = z.object({
  data: z.object({
    reference: z.string().min(1),
    checkout_url: z.url().nullish(),
    payment_url: z.url().nullish(),
    environment: z.string().nullish(),
  }),
});

export type CreatedPayment = { reference: string; redirectUrl: string; environment: string | null };

/** Crée un paiement sur la page de paiement GeniusPay (mobile money ou carte, au choix du client). */
export async function createPayment(input: {
  amount: number;
  description: string;
  customer: { name?: string | null; email?: string | null; country?: string };
  successUrl: string;
  errorUrl: string;
  metadata: Record<string, string>;
}): Promise<CreatedPayment> {
  const customer = Object.fromEntries(
    Object.entries(input.customer).filter(([, value]) => typeof value === "string" && value),
  );
  const body = await call("/payments", {
    method: "POST",
    body: JSON.stringify({
      amount: input.amount,
      currency: "XOF",
      description: input.description,
      ...(Object.keys(customer).length > 0 ? { customer } : {}),
      success_url: input.successUrl,
      error_url: input.errorUrl,
      metadata: input.metadata,
    }),
  });
  const { data } = createdSchema.parse(body);
  const redirectUrl = data.checkout_url ?? data.payment_url;
  if (!redirectUrl) throw new Error("GeniusPay : aucune URL de paiement dans la réponse");
  return { reference: data.reference, redirectUrl, environment: data.environment ?? null };
}

const statusSchema = z.object({
  data: z.object({
    reference: z.string(),
    amount: z.coerce.number(),
    currency: z.string().nullish(),
    status: z.string().nullish(),
    environment: z.string().nullish(),
  }),
});

export type PaymentStatus = z.infer<typeof statusSchema>["data"];

/** Statut d'un paiement, lu directement chez GeniusPay (source de vérité). */
export async function getPayment(reference: string): Promise<PaymentStatus> {
  const body = await call(`/payments/${encodeURIComponent(reference)}`);
  return statusSchema.parse(body).data;
}
