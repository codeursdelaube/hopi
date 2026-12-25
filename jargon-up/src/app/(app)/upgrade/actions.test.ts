import { beforeEach, describe, expect, it, vi } from "vitest";

type Result = { data?: unknown; error?: { message: string; code?: string } | null; count?: number };

let plan: "free" | "premium";
let pending: Result;
let insertResult: Result;
let recentCount: number;
const updates: { values: unknown; filters: [string, unknown][] }[] = [];
const createPayment = vi.fn();
const syncPayment = vi.fn();

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "localhost:3000" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error(`REDIRECT:${url}`), { digest: `NEXT_REDIRECT;${url}` });
  },
  unstable_rethrow: (error: unknown) => {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
  },
}));
vi.mock("@/lib/auth/session", () => ({
  requireProfile: async () => ({ id: "user-1", display_name: "Ama", plan }),
}));
vi.mock("@/lib/payments/geniuspay", () => ({
  isGeniusPayConfigured: () => true,
  createPayment: (...args: unknown[]) => createPayment(...args),
}));
vi.mock("@/lib/payments/sync", () => ({
  syncPayment: (...args: unknown[]) => syncPayment(...args),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => {
      let op: "select" | "count" | "insert" | "update" = "select";
      let values: unknown;
      const filters: [string, unknown][] = [];
      const resolve = (): Result => {
        if (op === "count") return { count: recentCount, error: null };
        if (op === "insert") return insertResult;
        if (op === "update") {
          updates.push({ values, filters });
          return { error: null };
        }
        return pending;
      };
      const query = {
        select: (_cols: string, opts?: { head?: boolean }) => {
          if (opts?.head) op = "count";
          return query;
        },
        insert: () => {
          op = "insert";
          return query;
        },
        update: (v: unknown) => {
          op = "update";
          values = v;
          return query;
        },
        eq: (column: string, value: unknown) => {
          filters.push([column, value]);
          return query;
        },
        gte: () => query,
        maybeSingle: async () => resolve(),
        single: async () => resolve(),
        then: (ok: (r: Result) => unknown) => Promise.resolve(resolve()).then(ok),
      };
      return query;
    },
  }),
}));

const { startCheckout } = await import("./actions");
const { PREMIUM_PRICE } = await import("@/lib/payments/premium");

const recent = () => new Date(Date.now() - 60_000).toISOString();

describe("startCheckout", () => {
  beforeEach(() => {
    plan = "free";
    pending = { data: null, error: null };
    insertResult = { data: { id: "pay-new" }, error: null };
    recentCount = 0;
    updates.length = 0;
    createPayment.mockReset();
    syncPayment.mockReset();
    createPayment.mockResolvedValue({
      reference: "MTX-NEW",
      redirectUrl: "https://geniuspay.ci/checkout/MTX-NEW",
      environment: "sandbox",
    });
  });

  it("crée le paiement au bon prix et renvoie vers GeniusPay", async () => {
    await expect(startCheckout()).rejects.toThrow("REDIRECT:https://geniuspay.ci/checkout/MTX-NEW");
    expect(createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: PREMIUM_PRICE,
        successUrl: "http://localhost:3000/upgrade/retour?paiement=pay-new",
      }),
    );
  });

  it("compte déjà Premium : aucun nouveau paiement", async () => {
    plan = "premium";
    expect(await startCheckout()).toEqual({ ok: false, reason: "already" });
    expect(createPayment).not.toHaveBeenCalled();
  });

  it("paiement déjà en attente : on renvoie vers SA page, sans en créer un second", async () => {
    pending = {
      data: {
        id: "pay-1",
        reference: "MTX-1",
        amount: 5000,
        status: "pending",
        checkout_url: "https://geniuspay.ci/checkout/MTX-1",
        created_at: recent(),
      },
    };
    syncPayment.mockResolvedValue("pending");
    await expect(startCheckout()).rejects.toThrow("REDIRECT:https://geniuspay.ci/checkout/MTX-1");
    expect(createPayment).not.toHaveBeenCalled();
  });

  it("paiement en attente d'un autre mode (sandbox → live) : clôturé et remplacé", async () => {
    const prevKey = process.env.GENIUSPAY_API_KEY;
    process.env.GENIUSPAY_API_KEY = "pk_live_123456";
    try {
      pending = {
        data: {
          id: "pay-sandbox",
          reference: "SANDBOX_1",
          amount: PREMIUM_PRICE,
          status: "pending",
          checkout_url: "https://geniuspay.ci/checkout/SANDBOX_1",
          environment: "sandbox",
          created_at: recent(),
        },
      };
      await expect(startCheckout()).rejects.toThrow("REDIRECT:https://geniuspay.ci/checkout/MTX-NEW");
      expect(syncPayment).not.toHaveBeenCalled();
      expect(updates[0]).toEqual({
        values: { status: "failed" },
        filters: [
          ["id", "pay-sandbox"],
          ["status", "pending"],
        ],
      });
    } finally {
      if (prevKey === undefined) delete process.env.GENIUSPAY_API_KEY;
      else process.env.GENIUSPAY_API_KEY = prevKey;
    }
  });

  it("paiement en attente déjà réglé : Premium activé, pas de second débit", async () => {
    pending = {
      data: {
        id: "pay-1",
        reference: "MTX-1",
        amount: 5000,
        status: "pending",
        checkout_url: "https://geniuspay.ci/checkout/MTX-1",
        created_at: recent(),
      },
    };
    syncPayment.mockResolvedValue("completed");
    await expect(startCheckout()).rejects.toThrow("REDIRECT:/upgrade/retour?paiement=pay-1");
    expect(createPayment).not.toHaveBeenCalled();
  });

  it("paiement en attente échoué : on le clôt et on en crée un nouveau", async () => {
    pending = {
      data: {
        id: "pay-1",
        reference: "MTX-1",
        amount: 5000,
        status: "pending",
        checkout_url: "https://geniuspay.ci/checkout/MTX-1",
        created_at: recent(),
      },
    };
    syncPayment.mockResolvedValue("failed");
    await expect(startCheckout()).rejects.toThrow("REDIRECT:https://geniuspay.ci/checkout/MTX-NEW");
    expect(updates[0]).toEqual({
      values: { status: "failed" },
      filters: [
        ["id", "pay-1"],
        ["status", "pending"],
      ],
    });
  });

  it("double clic : l'index unique refuse le second paiement", async () => {
    insertResult = { data: null, error: { message: "duplicate", code: "23505" } };
    expect(await startCheckout()).toEqual({ ok: false, reason: "in_progress" });
    expect(createPayment).not.toHaveBeenCalled();
  });

  it("clic en cours de création (pas encore de référence) : on attend", async () => {
    pending = {
      data: {
        id: "pay-1",
        reference: null,
        amount: 5000,
        status: "pending",
        checkout_url: null,
        created_at: recent(),
      },
    };
    expect(await startCheckout()).toEqual({ ok: false, reason: "in_progress" });
    expect(createPayment).not.toHaveBeenCalled();
  });

  it("GeniusPay refuse la création : le paiement est clôturé pour ne rien bloquer", async () => {
    createPayment.mockRejectedValue(new Error("GeniusPay 500"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await startCheckout()).toEqual({ ok: false, reason: "error" });
    expect(updates.at(-1)).toEqual({ values: { status: "failed" }, filters: [["id", "pay-new"]] });
  });

  it("trop de tentatives dans l'heure : refus", async () => {
    recentCount = 5;
    expect(await startCheckout()).toEqual({ ok: false, reason: "too_many" });
  });
});
