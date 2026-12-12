import { OwnerOnlyNotice, PageHeader } from "@/components/admin/page-header";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { firm } from "@/content/site";
import { currentAdmin } from "@/lib/admin-session";
import { prisma } from "@/lib/db";
import { isOwner } from "@/lib/permissions";

export default async function SiteSettingsPage() {
  const admin = await currentAdmin();
  if (!isOwner(admin))
    return (
      <div>
        <PageHeader title="Site settings" />
        <OwnerOnlyNotice what="site settings" />
      </div>
    );
  const row = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  return (
    <div className="space-y-6">
      <PageHeader title="Site settings" description="Firm details and notices on the public website. Changes go live as soon as you save." />
      <SiteSettingsForm
        defaults={{ phone: firm.phone, email: firm.email, hours: firm.hours }}
        initial={{
          phone: row?.phone ?? "",
          email: row?.email ?? "",
          hours: row?.hours ?? "",
          announcement: row?.announcement ?? "",
          announcementActive: row?.announcementActive ?? false,
          clientPortalUrl: row?.clientPortalUrl ?? "",
        }}
      />
    </div>
  );
}
