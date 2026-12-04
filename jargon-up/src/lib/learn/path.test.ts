import { describe, expect, it } from "vitest";
import { buildPath, premiumUnitIds, type PathUnitInput } from "./path";

const unit = (id: string, level: PathUnitInput["level"], lessonIds: string[]): PathUnitInput => ({
  id,
  level,
  title_en: id,
  title_fr: id,
  lessons: lessonIds.map((l) => ({ id: l, title_en: l, xp_reward: 10 })),
});

const UNITS = [unit("u1", "A2", ["a", "b"]), unit("u2", "B1", ["c", "d"]), unit("u3", "B2", ["e"])];

const states = (path: ReturnType<typeof buildPath>) =>
  Object.fromEntries(path.flatMap((u) => u.lessons.map((l) => [l.id, l.state])));

describe("buildPath", () => {
  it("nouvel utilisateur A2 : seule la première leçon est ouverte", () => {
    expect(states(buildPath(UNITS, new Set(), "A2", true))).toEqual({
      a: "current",
      b: "locked",
      c: "locked",
      d: "locked",
      e: "locked",
    });
  });

  it("la leçon suivante s'ouvre quand la précédente est terminée", () => {
    expect(states(buildPath(UNITS, new Set(["a", "b"]), "A2", true))).toMatchObject({
      a: "completed",
      b: "completed",
      c: "current",
      d: "locked",
    });
  });

  it("niveau B1 : les unités A2 sont libres et le parcours commence en B1", () => {
    const path = buildPath(UNITS, new Set(), "B1", true);
    expect(states(path)).toEqual({
      a: "available",
      b: "available",
      c: "current",
      d: "locked",
      e: "locked",
    });
    expect(path[0].skipped).toBe(true);
    expect(path[1].skipped).toBe(false);
  });

  it("tout terminé à son niveau : on propose les unités sautées", () => {
    expect(states(buildPath(UNITS, new Set(["c", "d", "e"]), "B1", true))).toMatchObject({
      a: "current",
      b: "available",
    });
  });

  it("tout terminé : aucune leçon courante", () => {
    const path = buildPath(UNITS, new Set(["a", "b", "c", "d", "e"]), "A2", true);
    expect(Object.values(states(path)).every((s) => s === "completed")).toBe(true);
  });

  it("compte les leçons terminées par unité", () => {
    const path = buildPath(UNITS, new Set(["a"]), "A2", true);
    expect(path.map((u) => u.completedCount)).toEqual([1, 0, 0]);
  });
});

describe("cours payants", () => {
  const FIELD = [
    unit("a2", "A2", ["a"]),
    unit("b1-1", "B1", ["b"]),
    unit("b1-2", "B1", ["c"]),
    unit("b1-3", "B1", ["d"]),
    unit("b2-1", "B2", ["e"]),
    unit("b2-2", "B2", ["f"]),
  ];

  it("payants : tous les cours avancés et les deux derniers cours intermédiaires", () => {
    expect([...premiumUnitIds(FIELD)].sort()).toEqual(["b1-2", "b1-3", "b2-1", "b2-2"]);
  });

  it("un seul cours intermédiaire : il est payant", () => {
    expect([...premiumUnitIds(UNITS)].sort()).toEqual(["u2", "u3"]);
  });

  it("sans Premium : les leçons des cours payants sont verrouillées « premium »", () => {
    const path = buildPath(FIELD, new Set(["a", "b"]), "A2", false);
    expect(states(path)).toEqual({
      a: "completed",
      b: "completed",
      c: "premium",
      d: "premium",
      e: "premium",
      f: "premium",
    });
    expect(path.map((u) => u.paywalled)).toEqual([false, false, true, true, true, true]);
  });

  it("sans Premium, niveau B2 : le parcours propose les cours gratuits restants", () => {
    expect(states(buildPath(FIELD, new Set(), "B2", false))).toMatchObject({
      a: "current",
      b: "available",
      e: "premium",
    });
  });

  it("une leçon payante déjà terminée reste rejouable", () => {
    expect(states(buildPath(FIELD, new Set(["e"]), "A2", false)).e).toBe("completed");
  });

  it("avec Premium : rien n'est verrouillé par le paiement", () => {
    const path = buildPath(FIELD, new Set(["a", "b"]), "A2", true);
    expect(states(path).c).toBe("current");
    expect(path.every((u) => !u.paywalled)).toBe(true);
  });
});
