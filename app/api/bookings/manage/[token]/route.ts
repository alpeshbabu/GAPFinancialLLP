import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { toManagedBooking } from "@/lib/booking/managed";
import { findByToken, getSettings } from "@/lib/booking/service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const booking = await findByToken(token);
  if (!booking) return apiError(404, "NOT_FOUND", "Booking not found.");
  return NextResponse.json(toManagedBooking(booking, await getSettings(), new Date()), { headers: { "Cache-Control": "no-store" } });
}
