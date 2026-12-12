import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { sendPasswordLink } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Owner re-sends a "set/reset your password" email to a team member. */
export const POST = withAdmin<{ params: Promise<{ id: string }> }>(
  async (_req, ctx) => {
    const { id } = await ctx.params;
    const u = await prisma.user.findUnique({ where: { id }, select: { email: true, active: true } });
    if (!u) return apiError(404, "NOT_FOUND", "Team member not found.");
    if (!u.active) return apiError(409, "INVALID_STATE", "Reactivate this member first.");
    await sendPasswordLink(u.email);
    return NextResponse.json({ ok: true });
  },
  { ownerOnly: true },
);
