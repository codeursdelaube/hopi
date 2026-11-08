import "server-only";
import { latestFrozenWeek } from "@/lib/leaderboard/week";
import { createAdminClient } from "@/lib/supabase/admin";

export type ChampionCardData = {
  weekStart: string;
  userId: string;
  name: string | null;
  weeklyXp: number;
};

const COLUMNS = "week_start, user_id, display_name, weekly_xp";

type ChampionRow = {
  week_start: string;
  user_id: string;
  display_name: string | null;
  weekly_xp: number;
};

function toCard(row: ChampionRow): ChampionCardData {
  return {
    weekStart: row.week_start,
    userId: row.user_id,
    name: row.display_name,
    weeklyXp: row.weekly_xp,
  };
}

/**
 * Champion de la dernière semaine figée. L'élection se fait au premier passage après dimanche
 * 18 h : aucune tâche planifiée à surveiller, et la base garantit un seul champion par semaine.
 */
export async function loadLatestChampion(now: Date): Promise<ChampionCardData | null> {
  const week = latestFrozenWeek(now);
  if (!week) return null;
  const admin = createAdminClient();

  const read = async () => {
    const { data, error } = await admin
      .from("weekly_champions")
      .select(COLUMNS)
      .eq("week_start", week)
      .maybeSingle();
    if (error) throw new Error(`Chargement du champion : ${error.message}`);
    return data;
  };

  const existing = await read();
  if (existing) return toCard(existing);

  const { error } = await admin.rpc("crown_weekly_champion");
  if (error) throw new Error(`Élection du champion : ${error.message}`);
  const crowned = await read();
  return crowned ? toCard(crowned) : null;
}

/** Carte gagnée que le champion n'a pas encore célébrée (la plus récente). */
export async function loadPendingCelebration(userId: string): Promise<ChampionCardData | null> {
  const { data, error } = await createAdminClient()
    .from("weekly_champions")
    .select(COLUMNS)
    .eq("user_id", userId)
    .is("celebrated_at", null)
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Chargement de la célébration : ${error.message}`);
  return data ? toCard(data) : null;
}

/** Toutes les cartes gagnées par l'utilisateur, les plus récentes d'abord. */
export async function loadMyChampionCards(userId: string): Promise<ChampionCardData[]> {
  const { data, error } = await createAdminClient()
    .from("weekly_champions")
    .select(COLUMNS)
    .eq("user_id", userId)
    .order("week_start", { ascending: false });
  if (error) throw new Error(`Chargement des cartes : ${error.message}`);
  return data.map(toCard);
}
