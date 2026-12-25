"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPromoAdminUser } from "@/lib/auth/promo-admin";
import {
  generatePromoCode,
  isValidPromoCodeFormat,
  normalizePromoCode,
  promoExpiresAt,
} from "@/lib/payments/promo";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Row } from "@/types/database";

export type PromoCodeRow = Pick<
  Row<"promo_codes">,
  "id" | "code" | "max_uses" | "used_count" | "expires_at" | "is_active" | "created_at"
>;

const createSchema = z.object({
  customCode: z.string().trim().max(40).optional(),
  maxUses: z.coerce.number().int().min(1).max(10000),
  validityDays: z.coerce.number().int().min(1).max(365),
});

export type CreatePromoResult =
  | { ok: true; promo: PromoCodeRow }
  | { ok: false; reason: "forbidden" | "invalid" | "duplicate" | "error" };

export async function createPromoCode(input: {
  customCode?: string;
  maxUses: number;
  validityDays: number;
}): Promise<CreatePromoResult> {
  const adminUser = await getPromoAdminUser();
  if (!adminUser) return { ok: false, reason: "forbidden" };

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };

  const rawCustom = parsed.data.customCode?.trim() ?? "";
  const code = rawCustom ? normalizePromoCode(rawCustom) : generatePromoCode();
  if (!isValidPromoCodeFormat(code)) return { ok: false, reason: "invalid" };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("promo_codes")
    .insert({
      code,
      max_uses: parsed.data.maxUses,
      expires_at: promoExpiresAt(parsed.data.validityDays).toISOString(),
      created_by: adminUser.id,
    })
    .select("id, code, max_uses, used_count, expires_at, is_active, created_at")
    .single();

  if (error) {
    if (error.code === "23505") return { ok: false, reason: "duplicate" };
    console.error("Création code promo :", error);
    return { ok: false, reason: "error" };
  }

  revalidatePath("/settings");
  return { ok: true, promo: data };
}

export async function togglePromoCode(
  id: string,
  isActive: boolean,
): Promise<{ ok: boolean }> {
  const adminUser = await getPromoAdminUser();
  if (!adminUser) return { ok: false };
  if (!z.uuid().safeParse(id).success) return { ok: false };

  const { error } = await createAdminClient()
    .from("promo_codes")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) {
    console.error("Mise à jour code promo :", error);
    return { ok: false };
  }

  revalidatePath("/settings");
  return { ok: true };
}

export async function deletePromoCode(id: string): Promise<{ ok: boolean }> {
  const adminUser = await getPromoAdminUser();
  if (!adminUser) return { ok: false };
  if (!z.uuid().safeParse(id).success) return { ok: false };

  const { error } = await createAdminClient().from("promo_codes").delete().eq("id", id);

  if (error) {
    console.error("Suppression code promo :", error);
    return { ok: false };
  }

  revalidatePath("/settings");
  return { ok: true };
}
