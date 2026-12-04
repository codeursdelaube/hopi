import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { paymentMode, paymentOutcome, reusablePending, verifyWebhookSignature } from "./premium";

describe("paymentOutcome", () => {
  it("seul un paiement réussi active le Premium", () => {
    expect(paymentOutcome("completed")).toBe("completed");
    expect(paymentOutcome("success")).toBe("completed");
  });

  it("échecs, annulations, expirations et remboursements : échoué", () => {
    for (const status of ["failed", "cancelled", "expired", "refunded"]) {
      expect(paymentOutcome(status)).toBe("failed");
    }
  });

  it("statut inconnu ou absent : en attente, jamais payé", () => {
    expect(paymentOutcome("pending")).toBe("pending");
    expect(paymentOutcome("processing")).toBe("pending");
    expect(paymentOutcome(null)).toBe("pending");
    expect(paymentOutcome("weird")).toBe("pending");
  });
});

describe("verifyWebhookSignature", () => {
  const secret = "whsec_test";
  const rawBody = '{"event":"payment.success","data":{"reference":"MTX-1"}}';
  const now = new Date("2026-12-04T12:00:00Z");
  const timestamp = String(Math.floor(now.getTime() / 1000));
  const sign = (ts: string, body = rawBody) =>
    createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");

  it("accepte une signature valide", () => {
    expect(
      verifyWebhookSignature({ rawBody, signature: sign(timestamp), timestamp, secret, now }),
    ).toBe(true);
  });

  it("refuse un corps modifié, un mauvais secret ou une signature absente", () => {
    const signature = sign(timestamp);
    expect(
      verifyWebhookSignature({ rawBody: rawBody + " ", signature, timestamp, secret, now }),
    ).toBe(false);
    expect(
      verifyWebhookSignature({ rawBody, signature, timestamp, secret: "whsec_autre", now }),
    ).toBe(false);
    expect(verifyWebhookSignature({ rawBody, signature: null, timestamp, secret, now })).toBe(
      false,
    );
  });

  it("refuse un webhook trop ancien (rejeu)", () => {
    const old = String(Number(timestamp) - 301);
    expect(
      verifyWebhookSignature({ rawBody, signature: sign(old), timestamp: old, secret, now }),
    ).toBe(false);
  });
});

describe("reusablePending", () => {
  const now = new Date("2026-12-04T12:00:00Z");
  const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000).toISOString();

  it("paiement tout juste créé, sans référence : on attend (autre clic en cours)", () => {
    expect(reusablePending({ reference: null, checkout_url: null, created_at: ago(10) }, now)).toBe(
      "wait",
    );
  });

  it("création interrompue depuis longtemps : on le clôt", () => {
    expect(
      reusablePending({ reference: null, checkout_url: null, created_at: ago(600) }, now),
    ).toBe("expire");
  });

  it("paiement récent avec référence : on relit son statut pour le réutiliser", () => {
    expect(
      reusablePending(
        { reference: "MTX-1", checkout_url: "https://x", created_at: ago(3600) },
        now,
      ),
    ).toBe("check");
  });

  it("lien de paiement de plus de 23 h : on le clôt", () => {
    expect(
      reusablePending(
        { reference: "MTX-1", checkout_url: "https://x", created_at: ago(24 * 3600) },
        now,
      ),
    ).toBe("expire");
  });
});

describe("paymentMode", () => {
  it("clé live → production, tout le reste → sandbox", () => {
    expect(paymentMode("sk_live_abc")).toBe("live");
    expect(paymentMode("gp_live_abc")).toBe("live");
    expect(paymentMode("sk_sandbox_abc")).toBe("sandbox");
    expect(paymentMode(undefined)).toBe("sandbox");
  });
});
