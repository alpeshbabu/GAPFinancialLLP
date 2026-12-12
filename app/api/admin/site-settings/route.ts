import { NextResponse } from "next/server";
import { readJson, validationError } from "@/lib/api";
import { withAdmin } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { revalidateSite } from "@/lib/revalidate";
import { siteSettingsSchema } from "@/lib/validation/portal";

export const dynamic = "force-dynamic";

export const PUT = withAdmin(
  async (req) => {
    const parsed = siteSettingsSchema.safeParse(await readJson(req));
    if (!parsed.success) return validationError(parsed.error);
    const d = parsed.data;
    const data = {
      phone: d.phone ?? null,
      email: d.email ?? null,
      hours: d.hours ?? null,
      announcement: d.announcement ?? null,
      announcementActive: d.announcementActive && Boolean(d.announcement),
      clientPortalUrl: d.clientPortalUrl,
    };
    await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
    revalidateSite();
    return NextResponse.json({ ok: true });
  },
  { ownerOnly: true },
);
