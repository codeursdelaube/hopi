/** Compte administrateur autorisé à créer et gérer les codes promo depuis les Réglages. */
export const PROMO_ADMIN_EMAIL = "adokoueric117@gmail.com";

/** Alphabet lisible sans caractères ambigus (0/O, 1/I/L). */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Durées de validité proposées dans l'interface d'administration (en jours). */
export const PROMO_VALIDITY_OPTIONS = [1, 3, 7, 14, 30, 90, 365] as const;

export type PromoValidityDays = (typeof PROMO_VALIDITY_OPTIONS)[number];

export type PromoStatus = "active" | "inactive" | "expired" | "exhausted";

export function isPromoAdminEmail(email: string | null | undefined): boolean {
  return typeof email === "string" && email.trim().toLowerCase() === PROMO_ADMIN_EMAIL;
}

/** Normalise un code saisi par l'utilisateur ou l'administrateur. */
export function normalizePromoCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/[^A-Z0-9_-]/g, "");
}

/** Vérifie qu'un code normalisé respecte le format autorisé. */
export function isValidPromoCodeFormat(code: string): boolean {
  return /^[A-Z0-9_-]{4,32}$/.test(code);
}

/** Génère un code promo lisible de la forme `HOPI-XXXX-XXXX`. */
export function generatePromoCode(): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]);
  return `HOPI-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}`;
}

/** Calcule la date d'expiration à partir du nombre de jours de validité. */
export function promoExpiresAt(validityDays: number, now: Date = new Date()): Date {
  return new Date(now.getTime() + validityDays * 24 * 60 * 60 * 1000);
}

/** Détermine le statut affiché d'un code promo. */
export function promoCodeStatus(
  code: { is_active: boolean; expires_at: string; used_count: number; max_uses: number },
  now: Date = new Date(),
): PromoStatus {
  if (!code.is_active) return "inactive";
  if (new Date(code.expires_at).getTime() <= now.getTime()) return "expired";
  if (code.used_count >= code.max_uses) return "exhausted";
  return "active";
}
