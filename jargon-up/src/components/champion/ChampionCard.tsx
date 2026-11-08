import { Crown, Star } from "lucide-react";
import { Mascot } from "@/components/game/Mascot";
import { weekLabel } from "@/lib/leaderboard/week";
import { fr } from "@/lib/i18n/fr";

const t = fr.champion;
const lb = fr.leaderboard;

/** Mêmes couleurs dans les deux thèmes : c'est un objet de collection. */
const CARD_STYLE =
  "border-4 border-[#ffd25c] bg-linear-to-br from-[#2a1a6e] via-[#5f4bd1] to-[#2a1a6e] text-white";

type Props = {
  name: string | null;
  weeklyXp: number;
  weekStart: string;
  /** Valeur affichée pendant l'animation (compteur d'XP) ; le vrai total par défaut. */
  displayedXp?: number;
};

/** La carte gagnée par le Maître Hopi de la semaine. */
export function ChampionCard({ name, weeklyXp, weekStart, displayedXp = weeklyXp }: Props) {
  const shownName = name ?? lb.anonymous;
  return (
    <article
      aria-label={`${t.title} : ${shownName}, ${lb.xp(weeklyXp)}, ${t.week(weekLabel(weekStart))}`}
      className={`flex w-full max-w-xs flex-col items-center gap-2 rounded-box p-5 text-center shadow-xl ${CARD_STYLE}`}
    >
      <Crown className="size-10 text-[#ffd25c]" fill="currentColor" aria-hidden />
      <p aria-hidden className="font-display text-lg leading-tight font-bold text-[#ffd25c]">
        {t.title}
      </p>
      <Mascot mood="proud" size={110} label="" />
      <p aria-hidden className="w-full font-display text-2xl leading-tight font-bold break-words">
        {shownName}
      </p>
      <p
        aria-hidden
        className="flex items-center gap-2 font-display text-3xl font-bold text-[#ffd25c] tabular-nums"
      >
        <Star className="size-7" fill="currentColor" /> {lb.xp(displayedXp)}
      </p>
      <p aria-hidden className="text-sm text-white/80">
        {t.week(weekLabel(weekStart))}
      </p>
    </article>
  );
}

/** Version compacte, en tête du classement. */
export function ChampionStrip({
  name,
  weeklyXp,
  weekStart,
  mine,
}: Omit<Props, "displayedXp"> & { mine: boolean }) {
  const shownName = name ?? lb.anonymous;
  return (
    <div className={`flex items-center gap-3 rounded-box px-3 py-2 ${CARD_STYLE}`}>
      <Crown className="size-9 shrink-0 text-[#ffd25c]" fill="currentColor" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-[#ffd25c]">{t.title}</p>
        <p className="truncate font-display text-lg font-bold">
          {shownName}
          {mine && <span className="ml-2 badge badge-sm badge-warning">{lb.you}</span>}
        </p>
        <p className="truncate text-xs text-white/80">{t.week(weekLabel(weekStart))}</p>
      </div>
      <span className="shrink-0 font-display font-bold text-[#ffd25c]">{lb.xp(weeklyXp)}</span>
    </div>
  );
}
