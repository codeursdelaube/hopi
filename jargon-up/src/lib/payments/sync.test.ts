import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const getPayment = vi.fn();
const rpc = vi.fn();
const updates: unknown[] = [];

vi.mock("@/lib/payments/geniuspay", () => ({
  getPayment: (...args: unknown[]) => getPayment(...args),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: (...args: unknown[]) => rpc(...args),
    from: () => {
      const query = {
        update: (values: unknown) => {
          updates.push(values);
          return query;
        },
        eq: () => query,
        then: (ok: (r: { error: null }) => unknown) => Promise.resolve({ error: null }).then(ok),
      };
      return query;
    },
  }),
}));

const { syncPayment } = await import("./sync");

const row = { reference: "MTX-1", amount: 5000, status: "pending" };

describe("syncPayment", () => {
  beforeEach(() => {
    getPayment.mockReset();
    rpc.mockReset();
    rpc.mockResolvedValue({ data: true, error: null });
    updates.length = 0;
  });

  it("payé chez GeniusPay : active le Premium via la fonction atomique", async () => {
    getPayment.mockResolvedValue({
      reference: "MTX-1",
      amount: 5000,
      currency: "XOF",
      status: "completed",
    });
    expect(await syncPayment(row)).toBe("completed");
    expect(rpc).toHaveBeenCalledWith("complete_payment", { p_reference: "MTX-1" });
  });

  it("déjà validé : aucun appel à GeniusPay ni nouvelle activation (idempotent)", async () => {
    expect(await syncPayment({ ...row, status: "completed" })).toBe("completed");
    expect(getPayment).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("montant différent de l'achat : rien n'est activé", async () => {
    getPayment.mockResolvedValue({
      reference: "MTX-1",
      amount: 200,
      currency: "XOF",
      status: "completed",
    });
    expect(await syncPayment(row)).toBe("failed");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("paiement échoué : marqué échoué", async () => {
    getPayment.mockResolvedValue({
      reference: "MTX-1",
      amount: 5000,
      currency: "XOF",
      status: "failed",
    });
    expect(await syncPayment(row)).toBe("failed");
    expect(updates).toEqual([{ status: "failed" }]);
  });

  it("toujours en attente : rien ne change", async () => {
    getPayment.mockResolvedValue({
      reference: "MTX-1",
      amount: 5000,
      currency: "XOF",
      status: "pending",
    });
    expect(await syncPayment(row)).toBe("pending");
    expect(rpc).not.toHaveBeenCalled();
    expect(updates).toEqual([]);
  });
});
