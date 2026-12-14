import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { issueFormToken, type FormScope } from "@/lib/form-token";

export const dynamic = "force-dynamic";

const SCOPES: ReadonlySet<string> = new Set<FormScope>(["booking", "inquiry"]);

/** Issues a signed form-timing token; the booking and contact forms fetch one on load and send it back on submit. */
export async function GET(req: Request) {
  const scope = new URL(req.url).searchParams.get("scope") ?? "";
  if (!SCOPES.has(scope)) return apiError(400, "VALIDATION_ERROR", "Unknown scope.");
  return NextResponse.json({ token: issueFormToken(scope as FormScope) }, { headers: { "Cache-Control": "no-store" } });
}
