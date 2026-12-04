import type { Level } from "@/types/database";

/** `premium` : leçon d'un cours payant, pour un compte qui n'a pas encore débloqué Premium. */
export type LessonState = "completed" | "current" | "available" | "locked" | "premium";

export type PathUnitInput = {
  id: string;
  level: Level;
  title_en: string;
  title_fr: string;
  lessons: { id: string; title_en: string; xp_reward: number }[];
};

export type PathLesson = PathUnitInput["lessons"][number] & { state: LessonState };

export type PathUnit = Omit<PathUnitInput, "lessons"> & {
  lessons: PathLesson[];
  completedCount: number;
  /** Unité d'un niveau inférieur à celui de l'utilisateur : jouable librement, pas obligatoire. */
  skipped: boolean;
  /** Cours payant que l'utilisateur n'a pas débloqué (ses leçons non terminées sont `premium`). */
  paywalled: boolean;
};

const LEVEL_RANK: Record<Level, number> = { A2: 0, B1: 1, B2: 2 };

/** Nombre de cours intermédiaires (B1), pris à la fin du niveau, réservés au Premium. */
export const PREMIUM_B1_UNITS = 2;

/**
 * Cours payants d'une filière (unités déjà triées) : tous les cours avancés (B2) et les
 * deux derniers cours intermédiaires (B1). Débutant (A2) et le reste du B1 restent gratuits.
 */
export function premiumUnitIds(units: readonly Pick<PathUnitInput, "id" | "level">[]): Set<string> {
  const b1 = units.filter((u) => u.level === "B1");
  return new Set([
    ...b1.slice(Math.max(0, b1.length - PREMIUM_B1_UNITS)).map((u) => u.id),
    ...units.filter((u) => u.level === "B2").map((u) => u.id),
  ]);
}

/**
 * Calcule l'état de chaque leçon du parcours (unités et leçons déjà triées).
 *
 * - Les leçons terminées sont `completed` (rejouables).
 * - Les unités sous le niveau de l'utilisateur sont `available` : il peut les faire, sans obligation.
 * - La première leçon non terminée (hors unités sautées) est `current` ; tout ce qui suit est `locked`.
 * - Si tout est terminé à son niveau, la `current` devient la première leçon restante d'une unité sautée.
 * - Sans Premium, les leçons non terminées des cours payants sont `premium` (jamais `current`) ;
 *   celles déjà terminées restent rejouables.
 */
export function buildPath(
  units: PathUnitInput[],
  completedLessonIds: ReadonlySet<string>,
  userLevel: Level,
  hasPremium: boolean,
): PathUnit[] {
  const paywalledIds = hasPremium ? new Set<string>() : premiumUnitIds(units);
  const isSkipped = (u: PathUnitInput) => LEVEL_RANK[u.level] < LEVEL_RANK[userLevel];
  const ordered = units
    .filter((u) => !paywalledIds.has(u.id))
    .flatMap((u) => u.lessons.map((l) => ({ lesson: l, skipped: isSkipped(u) })));

  const current =
    ordered.find((x) => !x.skipped && !completedLessonIds.has(x.lesson.id)) ??
    ordered.find((x) => !completedLessonIds.has(x.lesson.id));
  const currentId = current?.lesson.id ?? null;

  return units.map((unit) => {
    const skipped = isSkipped(unit);
    const paywalled = paywalledIds.has(unit.id);
    const lessons = unit.lessons.map((lesson): PathLesson => {
      let state: LessonState;
      if (completedLessonIds.has(lesson.id)) state = "completed";
      else if (paywalled) state = "premium";
      else if (lesson.id === currentId) state = "current";
      else if (skipped) state = "available";
      else state = "locked";
      return { ...lesson, state };
    });
    return {
      ...unit,
      lessons,
      skipped,
      paywalled,
      completedCount: lessons.filter((l) => l.state === "completed").length,
    };
  });
}
