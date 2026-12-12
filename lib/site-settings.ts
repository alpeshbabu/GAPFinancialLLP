import "server-only";
import { cache } from "react";
import { firm } from "@/content/site";
import { prisma } from "@/lib/db";

export type PublicSiteSettings = {
  phone: string;
  phoneHref: string;
  email: string;
  hours: string;
  announcement: string | null;
  clientPortalUrl: string | null;
};

export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `tel:+${digits.length === 10 ? `1${digits}` : digits}`;
}

/**
 * Firm details edited in Admin → Site settings, falling back to content/site.ts.
 * Marketing pages stay statically rendered; saving settings revalidates them (see revalidateSite).
 * If the database is unreachable (e.g. a CI build), the defaults are used.
 */
export const getSiteSettings = cache(async (): Promise<PublicSiteSettings> => {
  const row = await prisma.siteSettings.findUnique({ where: { id: 1 } }).catch(() => null);
  const phone = row?.phone || firm.phone;
  return {
    phone,
    phoneHref: row?.phone ? telHref(row.phone) : firm.phoneHref,
    email: row?.email || firm.email,
    hours: row?.hours || firm.hours,
    announcement: row?.announcementActive && row.announcement ? row.announcement : null,
    clientPortalUrl: row?.clientPortalUrl || null,
  };
});
