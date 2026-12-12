import { NextResponse } from "next/server";
import { apiError, readJson, validationError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { fileInsightSlugs } from "@/lib/insights";
import { canPublishInsight } from "@/lib/permissions";
import { revalidateSite } from "@/lib/revalidate";
import { insightActionSchema, insightSaveSchema } from "@/lib/validation/portal";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAdmin<Ctx>(async (req, ctx, admin) => {
  const { id } = await ctx.params;
  const current = await prisma.insight.findUnique({ where: { id } });
  if (!current) return apiError(404, "NOT_FOUND", "Article not found.");
  const parsed = insightActionSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const { action, ...fields } = parsed.data;

  if (action !== "save" && !canPublishInsight(admin))
    return apiError(403, "FORBIDDEN", "Only the firm owner can publish or unpublish articles.");
  if (current.status === "PUBLISHED" && !canPublishInsight(admin))
    return apiError(403, "FORBIDDEN", "Only the firm owner can edit a published article.");

  // Publishing needs a complete article, so validate the merged result in full.
  const merged = insightSaveSchema.safeParse({ ...current, ...fields });
  if (!merged.success) return validationError(merged.error);
  if (merged.data.slug !== current.slug && fileInsightSlugs().includes(merged.data.slug))
    return apiError(409, "CONFLICT", "That URL is already used by another article.", { slug: "Already in use" });

  const data: Prisma.InsightUpdateInput = { ...merged.data };
  if (action === "publish") Object.assign(data, { status: "PUBLISHED", publishedAt: current.publishedAt ?? new Date() });
  if (action === "unpublish") data.status = "DRAFT";
  try {
    await prisma.insight.update({ where: { id }, data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return apiError(409, "CONFLICT", "That URL is already used by another article.", { slug: "Already in use" });
    throw e;
  }
  if (action !== "save" || current.status === "PUBLISHED") revalidateSite();
  return NextResponse.json({ id });
});

export const DELETE = withAdmin<Ctx>(
  async (_req, ctx) => {
    const { id } = await ctx.params;
    const current = await prisma.insight.findUnique({ where: { id }, select: { status: true } });
    if (!current) return apiError(404, "NOT_FOUND", "Article not found.");
    await prisma.insight.delete({ where: { id } });
    if (current.status === "PUBLISHED") revalidateSite();
    return new NextResponse(null, { status: 204 });
  },
  { ownerOnly: true },
);
