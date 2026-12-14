import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Server signing secret shared by manage tokens and form-timing tokens (lib/form-token.ts). */
export function signingSecret(): string {
  const s = process.env.MANAGE_TOKEN_SECRET ?? process.env.BETTER_AUTH_SECRET;
  if (!s) throw new Error("MANAGE_TOKEN_SECRET or BETTER_AUTH_SECRET must be set");
  return s;
}
const secret = signingSecret;

/** Random, URL-safe booking id (used before insert so the token can be derived). */
export function generateBookingId(): string {
  return `bk_${randomBytes(12).toString("base64url")}`;
}

/**
 * Manage token: HMAC-SHA256(secret, bookingId) → 32 bytes, base64url (43 chars).
 * Unguessable without the server secret, re-derivable for reminder emails,
 * and only its SHA-256 hash is stored (NFR-5).
 */
export function manageTokenFor(bookingId: string): string {
  return createHmac("sha256", secret()).update(`manage:${bookingId}`).digest("base64url");
}

/** SHA-256 hex of the token — the only form stored in the DB. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Decision token for a team member's review link (confirm / decline a PENDING request without
 * signing in): HMAC-SHA256(secret, "decide:" + bookingId + ":" + userId). Bound to the recipient,
 * so the booking is assigned to whoever confirms. Verified by recomputation, never stored.
 */
export function decisionTokenFor(bookingId: string, userId: string): string {
  return createHmac("sha256", secret()).update(`decide:${bookingId}:${userId}`).digest("base64url");
}

export function verifyDecisionToken(bookingId: string, userId: string | undefined, token: string | undefined): boolean {
  if (!token || !userId) return false;
  const expected = Buffer.from(decisionTokenFor(bookingId, userId));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`ip:${ip}`).digest("hex").slice(0, 32);
}
