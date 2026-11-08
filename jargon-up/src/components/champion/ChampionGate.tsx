import { ChampionCelebration } from "@/components/champion/ChampionCelebration";
import { requireProfile } from "@/lib/auth/session";
import {
  loadLatestChampion,
  loadPendingCelebration,
  type ChampionCardData,
} from "@/lib/leaderboard/champions";
import { firstName } from "@/lib/push/reminder";
import { fr } from "@/lib/i18n/fr";

/** Lance l'animation si l'utilisateur a gagné une carte qu'il n'a pas encore célébrée. */
export async function ChampionGate() {
  const profile = await requireProfile();
  let pending: ChampionCardData | null = null;
  try {
    await loadLatestChampion(new Date());
    pending = await loadPendingCelebration(profile.id);
  } catch (e) {
    // Une fête manquée ne doit jamais empêcher d'utiliser l'appli.
    console.error("ChampionGate :", e);
  }
  if (!pending) return null;
  return (
    <ChampionCelebration
      name={pending.name}
      firstName={firstName(pending.name) ?? fr.leaderboard.anonymous}
      weeklyXp={pending.weeklyXp}
      weekStart={pending.weekStart}
      soundEnabled={profile.sound_enabled}
    />
  );
}
