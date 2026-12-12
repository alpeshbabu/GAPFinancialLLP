import { NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { canAccessClient } from "@/lib/permissions";
import { activityCreateSchema } from "@/lib/validation/portal";

export const dynamic = "force-dynamic";

export const POST = withAdmin<{ params: Promise<{ id: string }> }>(async (req, ctx, admin) => {
  const { id } = await ctx.params;
  const client = await prisma.client.findUnique({ where: { id }, select: { assignedToId: true } });
  if (!client || !canAccessClient(admin, client)) return apiError(404, "NOT_FOUND", "Client not found.");
  const parsed = activityCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const [activity] = await prisma.$transaction([
    prisma.clientActivity.create({
      data: { clientId: id, type: parsed.data.type, body: parsed.data.body, occurredAt: parsed.data.occurredAt ?? new Date(), authorId: admin.userId },
    }),
    prisma.client.update({ where: { id }, data: { updatedAt: new Date() } }),
  ]);
  return NextResponse.json({ id: activity.id }, { status: 201 });
});
