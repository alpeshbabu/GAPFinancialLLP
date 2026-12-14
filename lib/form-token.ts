import { createHmac, timingSafeEqual } from "node:crypto";
import { signingSecret } from "@/lib/booking/tokens";

/**
 * Form-timing token (NFR-5 native spam check).
 *
 * `GET /api/form-token?scope=…` issues `scope.issuedAtMs.signature` when a form loads; the form sends
 * it back as `formToken`. The server accepts it only if the signature is valid for this scope and the
 * token is at least FORM_TOKEN_MIN_MS old (bots submit instantly) and at most 2 h old. No state is
 * stored; the HMAC uses the same server secret as manage tokens.
 */
export type FormScope = "booking" | "inquiry";
export type FormTokenFailure = "missing" | "invalid" | "too_fast" | "expired";

export const FORM_TOKEN_MAX_AGE_MS = 2 * 60 * 60 * 1000;
const DEFAULT_MIN_AGE_MS = 3_000;

/** Minimum token age before it is accepted. `FORM_TOKEN_MIN_MS` overrides it (e2e sets 0). */
export function formTokenMinAgeMs(): number {
  const raw = process.env.FORM_TOKEN_MIN_MS;
  if (raw === undefined || raw === "") return DEFAULT_MIN_AGE_MS;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_MIN_AGE_MS;
}

function sign(scope: FormScope, issuedAt: number): string {
  return createHmac("sha256", signingSecret()).update(`form:${scope}:${issuedAt}`).digest("base64url");
}

export function issueFormToken(scope: FormScope, now = Date.now()): string {
  return `${scope}.${now}.${sign(scope, now)}`;
}

export function verifyFormToken(
  token: string | undefined,
  scope: FormScope,
  now = Date.now(),
): { ok: true } | { ok: false; reason: FormTokenFailure } {
  if (!token) return { ok: false, reason: "missing" };
  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, reason: "invalid" };
  const [tokenScope, issuedRaw, signature] = parts;
  if (tokenScope !== scope || !/^\d{1,16}$/.test(issuedRaw) || !signature) return { ok: false, reason: "invalid" };
  const issuedAt = Number(issuedRaw);
  const expected = Buffer.from(sign(scope, issuedAt));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: "invalid" };
  const age = now - issuedAt;
  if (age < formTokenMinAgeMs()) return { ok: false, reason: "too_fast" };
  if (age > FORM_TOKEN_MAX_AGE_MS) return { ok: false, reason: "expired" };
  return { ok: true };
}
