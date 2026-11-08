/**
 * Calendrier du Maître Hopi de la semaine (fonctions pures, testées).
 * Tout est en UTC, l'heure de Lomé, comme le classement en base : la semaine commence lundi à
 * 0 h et se fige dimanche à 18 h. Mêmes règles que supabase/migrations/…_weekly_champions.sql.
 */
const DAY_MS = 86_400_000;
const FREEZE_OFFSET_MS = 6 * DAY_MS + 18 * 3_600_000;
/** Première semaine concernée : on n'élit personne avant l'arrivée de la fonctionnalité. */
const FIRST_WEEK = "2026-11-02";

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Lundi 0 h (UTC) de la semaine de `now`. */
export function weekStart(now: Date): Date {
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysSinceMonday),
  );
}

/** Dimanche 18 h est passé : plus aucun XP ne compte jusqu'à lundi. */
export function isWeekFrozen(now: Date): boolean {
  return now.getTime() >= weekStart(now).getTime() + FREEZE_OFFSET_MS;
}

/** Dernière semaine figée (AAAA-MM-JJ), donc la dernière à avoir un champion, ou null. */
export function latestFrozenWeek(now: Date): string | null {
  const start = weekStart(now);
  const week = isWeekFrozen(now) ? start : new Date(start.getTime() - 7 * DAY_MS);
  const key = toDateKey(week);
  return key < FIRST_WEEK ? null : key;
}

function day(date: Date): string {
  return date.getUTCDate() === 1 ? "1er" : String(date.getUTCDate());
}

function month(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" }).format(date);
}

/** « du 2 au 8 novembre 2026 », « du 26 octobre au 1er novembre 2026 »… */
export function weekLabel(weekKey: string): string {
  const start = new Date(`${weekKey}T00:00:00Z`);
  const end = new Date(start.getTime() + 6 * DAY_MS);
  const endText = `${day(end)} ${month(end)} ${end.getUTCFullYear()}`;
  if (start.getUTCFullYear() !== end.getUTCFullYear()) {
    return `du ${day(start)} ${month(start)} ${start.getUTCFullYear()} au ${endText}`;
  }
  return start.getUTCMonth() === end.getUTCMonth()
    ? `du ${day(start)} au ${endText}`
    : `du ${day(start)} ${month(start)} au ${endText}`;
}
