import "server-only";
import { cache } from "react";
import { isPromoAdminEmail } from "@/lib/payments/promo";
import { createClient } from "@/lib/supabase/server";

/**
 * Vérifie côté serveur auprès de Supabase Auth que l'utilisateur connecté
 * est bien l'administrateur autorisé à gérer les codes promo.
 */
export const getPromoAdminUser = cache(async (): Promise<{ id: string; email: string } | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user || !isPromoAdminEmail(data.user.email)) return null;
  return { id: data.user.id, email: data.user.email! };
});
