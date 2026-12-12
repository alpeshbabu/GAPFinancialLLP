import { NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { fileInsightSlugs } from "@/lib/insights";
import { insightSaveSchema } from "@/lib/validation/portal";

export const dynamic = "force-dynamic";

/** New articles always start as drafts. */
export const POST = withAdmin(async (req, _ctx, admin) => {
  const parsed = insightSaveSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const { slug } = parsed.data;
  const clash = fileInsightSlugs().includes(slug) || (await prisma.insight.findUnique({ where: { slug }, select: { id: true } }));
  if (clash) return apiError(409, "CONFLICT", "That URL is already used by another article.", { slug: "Already in use" });
  const created = await prisma.insight.create({ data: { ...parsed.data, status: "DRAFT", authorId: admin.userId } });
  return NextResponse.json({ id: created.id }, { status: 201 });
});
