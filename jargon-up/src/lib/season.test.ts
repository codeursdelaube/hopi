import { describe, expect, it } from "vitest";
import { isChristmasSeason } from "./season";

const day = (month: number, date: number) => new Date(2026, month - 1, date, 12);

describe("isChristmasSeason", () => {
  it("du 1er décembre au 1er janvier inclus", () => {
    expect(isChristmasSeason(day(12, 1))).toBe(true);
    expect(isChristmasSeason(day(12, 25))).toBe(true);
    expect(isChristmasSeason(day(12, 31))).toBe(true);
    expect(isChristmasSeason(day(1, 1))).toBe(true);
    expect(isChristmasSeason(day(1, 2))).toBe(false);
  });

  it("le reste de l'année : pas de décor", () => {
    expect(isChristmasSeason(day(11, 30))).toBe(false);
    expect(isChristmasSeason(day(1, 6))).toBe(false);
    expect(isChristmasSeason(day(7, 14))).toBe(false);
  });
});
