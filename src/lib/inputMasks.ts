/**
 * Centralized input masking and regex validation utilities for 3Uqab Perfume.
 * Keeps all storefront and admin forms clean, consistent, and free of invalid input.
 */

// ─── Strict Validation Regexes ──────────────────────────────────────────────
export const NAME_REGEX = /^[A-Za-z\u0600-\u06FF][A-Za-z\u0600-\u06FF\s'-]{1,49}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PAKISTAN_PHONE_REGEX =
  /^(?:\+92\s?3\d{2}\s?\d{7}|03\d{2}-?\d{7})$/;
export const ADDRESS_REGEX = /^[A-Za-z0-9\u0600-\u06FF\s,./#&'()-]{8,250}$/;
export const VOUCHER_CODE_REGEX = /^[A-Z0-9_-]{2,30}$/;

// ─── Live Input Masks & Sanitizers ──────────────────────────────────────────

/**
 * Allows only letters (English/Urdu), spaces, hyphens, and apostrophes; collapses extra spaces.
 */
export function maskName(raw: string): string {
  return raw
    .replace(/[^A-Za-z\u0600-\u06FF\s'-]/g, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, 50);
}

/**
 * Strips whitespace from email inputs as the user types.
 */
export function maskEmail(raw: string): string {
  return raw.replace(/\s+/g, "").slice(0, 100);
}

/**
 * Live Pakistani mobile number mask.
 * - Typing `03149784156` formats to `0314-9784156`
 * - Typing `+923149784156` or `923149784156` formats to `+92 314 9784156`
 */
export function maskPakistanPhone(raw: string): string {
  const trimmed = raw.trim();
  const startsWithPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (!digits) return startsWithPlus ? "+" : "";

  // International +92 format (+92 3XX XXXXXXX)
  if (startsWithPlus || digits.startsWith("92")) {
    const body = digits.startsWith("92") ? digits.slice(2, 12) : digits.slice(0, 10);
    if (body.length === 0) return "+92";
    if (body.length <= 3) return `+92 ${body}`;
    return `+92 ${body.slice(0, 3)} ${body.slice(3, 10)}`;
  }

  // Local 03XX-XXXXXXX format
  const local = digits.slice(0, 11);
  if (local.length <= 4) return local;
  return `${local.slice(0, 4)}-${local.slice(4, 11)}`;
}

/**
 * Uppercases voucher code and strips invalid characters (only A-Z, 0-9, -, _).
 */
export function maskVoucherCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 30);
}

/**
 * Sanitizes street address to prevent invalid control chars while allowing normal punctuation.
 */
export function maskAddress(raw: string): string {
  return raw.replace(/[^A-Za-z0-9\u0600-\u06FF\s,./#&'()-]/g, "").slice(0, 250);
}
