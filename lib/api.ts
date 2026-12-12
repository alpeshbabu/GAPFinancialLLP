import { NextResponse } from "next/server";
import type { z } from "zod";

/** Error codes from spec/openapi.yaml (components.schemas.Error). */
export type ErrorCode =
  | "VALIDATION_ERROR"
  | "CAPTCHA_FAILED"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "CONFLICT"
  | "NOT_FOUND"
  | "SLOT_TAKEN"
  | "SLOT_UNAVAILABLE"
  | "BOOKING_LIMIT"
  | "CUTOFF_PASSED"
  | "INVALID_STATE"
  | "RATE_LIMITED"
  | "INTERNAL";

export function apiError(
  status: number,
  code: ErrorCode,
  message: string,
  fields?: Record<string, string>,
) {
  return NextResponse.json(
    { error: { code, message, ...(fields ? { fields } : {}) } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function validationError(error: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!fields[key]) fields[key] = issue.message;
  }
  return apiError(400, "VALIDATION_ERROR", "Some fields are invalid.", fields);
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
