import { NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { sendPasswordLink } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { teamCreateSchema } from "@/lib/validation/portal";

export const dynamic = "force-dynamic";

/** Add a team member and email them a link to set their password. Public sign-up stays disabled. */
export const POST = withAdmin(
  async (req) => {
    const parsed = teamCreateSchema.safeParse(await readJson(req));
    if (!parsed.success) return validationError(parsed.error);
    const exists = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
    if (exists) return apiError(409, "CONFLICT", "That email already has access.", { email: "Already on the team" });
    const user = await prisma.user.create({ data: { ...parsed.data, emailVerified: true } });
    await sendPasswordLink(user.email).catch(() => null); // owner can resend from the Team page
    return NextResponse.json({ id: user.id }, { status: 201 });
  },
  { ownerOnly: true },
);
