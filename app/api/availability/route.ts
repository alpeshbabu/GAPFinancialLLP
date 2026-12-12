import { NextResponse } from "next/server";
import { apiError, validationError } from "@/lib/api";
import { getAvailability } from "@/lib/booking/service";
import { availabilityQuerySchema } from "@/lib/validation/booking";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = availabilityQuerySchema.safeParse(params);
  if (!parsed.success) return validationError(parsed.error);
  const { from, to, excludeBookingId } = parsed.data;
  const result = await getAvailability(from, to, new Date(), excludeBookingId);
  if (!result.ok) return apiError(400, "VALIDATION_ERROR", result.message);
  return NextResponse.json(result.body, { headers: { "Cache-Control": "no-store" } });
}
