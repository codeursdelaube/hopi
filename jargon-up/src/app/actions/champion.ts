"use server";

import { z } from "zod";
import { requireProfile } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

/** L'animation a été vue : elle ne reviendra plus pour cette semaine, ni pour les précédentes. */
export async function markChampionCelebrated(weekStart: string): Promise<{ ok: boolean }> {
  if (!z.iso.date().safeParse(weekStart).success) return { ok: false };
  try {
    const profile = await requireProfile();
    const { error } = await createAdminClient()
      .from("weekly_champions")
      .update({ celebrated_at: new Date().toISOString() })
      .eq("user_id", profile.id)
      .lte("week_start", weekStart)
      .is("celebrated_at", null);
    if (error) throw new Error(error.message);
    return { ok: true };
  } catch (e) {
    console.error("markChampionCelebrated :", e);
    return { ok: false };
  }
}
