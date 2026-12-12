import { NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { toInquiry, withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { inquiryStatusSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export const PATCH = withAdmin<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  const { id } = await ctx.params;
  const parsed = inquiryStatusSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const exists = await prisma.inquiry.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return apiError(404, "NOT_FOUND", "Inquiry not found.");
  const updated = await prisma.inquiry.update({ where: { id }, data: { status: parsed.data.status } });
  return NextResponse.json(toInquiry(updated));
});
