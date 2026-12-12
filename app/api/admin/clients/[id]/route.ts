import { NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { canAccessClient, isOwner } from "@/lib/permissions";
import { clientUpdateSchema } from "@/lib/validation/portal";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAdmin<Ctx>(async (req, ctx, admin) => {
  const { id } = await ctx.params;
  const client = await prisma.client.findUnique({ where: { id }, select: { assignedToId: true } });
  // 404 (not 403) for clients outside a staff member's scope, so ids don't leak.
  if (!client || !canAccessClient(admin, client)) return apiError(404, "NOT_FOUND", "Client not found.");
  const parsed = clientUpdateSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const { assignedToId, ...rest } = parsed.data;
  const data: Prisma.ClientUncheckedUpdateInput = rest;
  if (assignedToId !== undefined) {
    if (!isOwner(admin)) return apiError(403, "FORBIDDEN", "Only the firm owner can reassign clients.");
    data.assignedToId = assignedToId;
  }
  try {
    await prisma.client.update({ where: { id }, data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return apiError(409, "CONFLICT", "Another client already uses this email.", { email: "Already a client" });
    throw e;
  }
  return NextResponse.json({ id });
});

export const DELETE = withAdmin<Ctx>(
  async (_req, ctx) => {
    const { id } = await ctx.params;
    const exists = await prisma.client.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return apiError(404, "NOT_FOUND", "Client not found.");
    // Removes the record and its activity log. Bookings and inquiries are kept.
    await prisma.client.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  },
  { ownerOnly: true },
);
