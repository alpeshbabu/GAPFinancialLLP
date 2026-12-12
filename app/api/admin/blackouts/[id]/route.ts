import { apiError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const DELETE = withAdmin<{ params: Promise<{ id: string }> }>(async (_req, ctx) => {
  const { id } = await ctx.params;
  const res = await prisma.blackoutPeriod.deleteMany({ where: { id } });
  if (res.count === 0) return apiError(404, "NOT_FOUND", "Blackout not found.");
  return new Response(null, { status: 204 });
}, { ownerOnly: true });
