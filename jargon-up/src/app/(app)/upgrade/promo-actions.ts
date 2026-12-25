"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/session";
import { isValidPromoCodeFormat, normalizePromoCode } from "@/lib/payments/promo";
import { createAdminClient } from "@/lib/supabase/admin";

export type RedeemPromoResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | "invalid"
        | "not_found"
        | "inactive"
        | "expired"
        | "exhausted"
        | "already_used"
        | "already_premium"
        | "error";
    };

/** Active Hopi Premium gratuitement à partir d'un code promo valide. */
export async function redeemPromoCode(rawCode: string): Promise<RedeemPromoResult> {
  const profile = await requireProfile();
  if (profile.plan === "premium") return { ok: false, reason: "already_premium" };

  const code = normalizePromoCode(rawCode);
  if (!isValidPromoCodeFormat(code)) return { ok: false, reason: "invalid" };

  const { data, error } = await createAdminClient().rpc("redeem_promo_code", {
    p_code: code,
    p_user_id: profile.id,
  });

  if (error) {
    console.error("Validation code promo :", error);
    return { ok: false, reason: "error" };
  }

  switch (data) {
    case "redeemed":
      revalidatePath("/upgrade");
      revalidatePath("/learn");
      revalidatePath("/profile");
      revalidatePath("/settings");
      return { ok: true };
    case "not_found":
    case "inactive":
    case "expired":
    case "exhausted":
    case "already_used":
    case "already_premium":
      return { ok: false, reason: data };
    default:
      return { ok: false, reason: "error" };
  }
}
