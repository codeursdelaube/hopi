import { describe, expect, it } from "vitest";
import { isWeekFrozen, latestFrozenWeek, weekLabel, weekStart } from "./week";

const at = (iso: string) => new Date(iso);

describe("semaine du classement (UTC)", () => {
  it("la semaine commence le lundi, y compris depuis un dimanche", () => {
    expect(weekStart(at("2026-11-08T23:59:00Z")).toISOString()).toBe("2026-11-02T00:00:00.000Z");
    expect(weekStart(at("2026-11-09T00:00:00Z")).toISOString()).toBe("2026-11-09T00:00:00.000Z");
  });

  it("le classement se fige dimanche à 18 h pile, jusqu'à lundi", () => {
    expect(isWeekFrozen(at("2026-11-08T17:59:59Z"))).toBe(false);
    expect(isWeekFrozen(at("2026-11-08T18:00:00Z"))).toBe(true);
    expect(isWeekFrozen(at("2026-11-08T23:59:59Z"))).toBe(true);
    expect(isWeekFrozen(at("2026-11-09T00:00:00Z"))).toBe(false);
  });

  it("dernière semaine figée : la semaine en cours seulement après dimanche 18 h", () => {
    expect(latestFrozenWeek(at("2026-11-08T18:00:00Z"))).toBe("2026-11-02");
    expect(latestFrozenWeek(at("2026-11-12T10:00:00Z"))).toBe("2026-11-02");
    expect(latestFrozenWeek(at("2026-11-15T18:00:00Z"))).toBe("2026-11-09");
  });

  it("aucune élection pour les semaines d'avant la fonctionnalité", () => {
    expect(latestFrozenWeek(at("2026-11-08T17:59:00Z"))).toBeNull();
  });
});

describe("weekLabel", () => {
  it("dans le même mois", () => {
    expect(weekLabel("2026-11-02")).toBe("du 2 au 8 novembre 2026");
  });

  it("à cheval sur deux mois, avec « 1er »", () => {
    expect(weekLabel("2026-10-26")).toBe("du 26 octobre au 1er novembre 2026");
  });

  it("à cheval sur deux années", () => {
    expect(weekLabel("2026-12-28")).toBe("du 28 décembre 2026 au 3 janvier 2027");
  });
});
