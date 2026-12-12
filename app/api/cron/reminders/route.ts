import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { runReminders } from "@/lib/booking/notifications";

export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: Request) {
  if (!authorized(req)) return apiError(401, "UNAUTHORIZED", "Invalid cron secret.");
  const result = await runReminders(new Date());
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
