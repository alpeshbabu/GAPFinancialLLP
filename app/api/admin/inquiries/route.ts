import { NextResponse } from "next/server";
import { z } from "zod";
import { validationError } from "@/lib/api";
import { toInquiry, withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const query = z.object({ status: z.enum(["NEW", "RESPONDED", "ARCHIVED"]).optional() });

export const GET = withAdmin(async (req) => {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return validationError(parsed.error);
  const rows = await prisma.inquiry.findMany({
    where: parsed.data.status ? { status: parsed.data.status } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json(rows.map(toInquiry), { headers: { "Cache-Control": "no-store" } });
});
