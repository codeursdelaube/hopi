import { describe, expect, it } from "vitest";
import {
  PROMO_ADMIN_EMAIL,
  generatePromoCode,
  isPromoAdminEmail,
  isValidPromoCodeFormat,
  normalizePromoCode,
  promoCodeStatus,
  promoExpiresAt,
} from "./promo";

describe("promo helpers", () => {
  it("autorise uniquement l'e-mail administrateur (insensible à la casse)", () => {
    expect(isPromoAdminEmail(PROMO_ADMIN_EMAIL)).toBe(true);
    expect(isPromoAdminEmail("  ADOKOUERIC117@GMAIL.COM ")).toBe(true);
    expect(isPromoAdminEmail("other@gmail.com")).toBe(false);
    expect(isPromoAdminEmail(null)).toBe(false);
    expect(isPromoAdminEmail(undefined)).toBe(false);
  });

  it("normalise et valide le format des codes promo", () => {
    expect(normalizePromoCode("  hopi-ab 12  ")).toBe("HOPI-AB12");
    expect(normalizePromoCode("noel_2026!")).toBe("NOEL_2026");
    expect(isValidPromoCodeFormat("HOPI-AB12")).toBe(true);
    expect(isValidPromoCodeFormat("AB")).toBe(false);
    expect(isValidPromoCodeFormat("A".repeat(33))).toBe(false);
  });

  it("génère des codes lisibles au format HOPI-XXXX-XXXX", () => {
    const code = generatePromoCode();
    expect(code).toMatch(/^HOPI-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    expect(isValidPromoCodeFormat(code)).toBe(true);
  });

  it("calcule la date d'expiration en jours", () => {
    const now = new Date("2026-12-25T00:00:00.000Z");
    expect(promoExpiresAt(7, now).toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });

  it("détermine correctement le statut d'un code promo", () => {
    const now = new Date("2026-12-25T12:00:00.000Z");
    const base = {
      is_active: true,
      expires_at: "2026-12-30T12:00:00.000Z",
      used_count: 1,
      max_uses: 5,
    };
    expect(promoCodeStatus(base, now)).toBe("active");
    expect(promoCodeStatus({ ...base, is_active: false }, now)).toBe("inactive");
    expect(
      promoCodeStatus({ ...base, expires_at: "2026-12-25T11:59:59.000Z" }, now),
    ).toBe("expired");
    expect(promoCodeStatus({ ...base, used_count: 5 }, now)).toBe("exhausted");
  });
});
