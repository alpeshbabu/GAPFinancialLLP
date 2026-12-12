import { NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { teamChangeError } from "@/lib/permissions";
import { teamUpdateSchema } from "@/lib/validation/portal";

export const dynamic = "force-dynamic";

export const PATCH = withAdmin<{ params: Promise<{ id: string }> }>(
  async (req, ctx, admin) => {
    const { id } = await ctx.params;
    const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, active: true } });
    if (!target) return apiError(404, "NOT_FOUND", "Team member not found.");
    const parsed = teamUpdateSchema.safeParse(await readJson(req));
    if (!parsed.success) return validationError(parsed.error);
    const owners = await prisma.user.count({ where: { role: "ADMIN", active: true } });
    const problem = teamChangeError(admin, target, parsed.data, owners);
    if (problem) return apiError(409, "INVALID_STATE", problem);
    await prisma.$transaction([
      prisma.user.update({ where: { id }, data: parsed.data }),
      // Deactivating signs them out everywhere, immediately.
      ...(parsed.data.active === false ? [prisma.session.deleteMany({ where: { userId: id } })] : []),
    ]);
    return NextResponse.json({ id });
  },
  { ownerOnly: true },
);
