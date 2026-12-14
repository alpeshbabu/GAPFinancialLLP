import "server-only";
import { verifyFormToken, type FormScope, type FormTokenFailure } from "@/lib/form-token";
import { isTurnstileConfigured, verifyTurnstile } from "@/lib/turnstile";

export const BOT_CHECK_MESSAGES: Record<FormTokenFailure | "turnstile", string> = {
  missing: "We couldn't verify this submission. Please refresh the page and try again.",
  invalid: "We couldn't verify this submission. Please refresh the page and try again.",
  too_fast: "That was quick — please take a moment to check your details, then try again.",
  expired: "This form has been open for a while. Please refresh the page and try again.",
  turnstile: "We couldn't verify you're human. Please try again.",
};

export type BotCheckResult = { ok: true } | { ok: false; reason: string; message: string };

/**
 * Native spam checks for the public forms (03 §3 step 1). The honeypot is handled by each route
 * (the two routes respond differently to it). Order: signed form-timing token, then Cloudflare
 * Turnstile only when TURNSTILE_SECRET_KEY is set.
 */
export async function botCheck(
  scope: FormScope,
  input: { formToken?: string; turnstileToken?: string; ip: string },
  now = Date.now(),
): Promise<BotCheckResult> {
  const token = verifyFormToken(input.formToken, scope, now);
  if (!token.ok) return { ok: false, reason: `form_token_${token.reason}`, message: BOT_CHECK_MESSAGES[token.reason] };
  if (isTurnstileConfigured() && !(await verifyTurnstile(input.turnstileToken, input.ip))) {
    return { ok: false, reason: "turnstile_failed", message: BOT_CHECK_MESSAGES.turnstile };
  }
  return { ok: true };
}
