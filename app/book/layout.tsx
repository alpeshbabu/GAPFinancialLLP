import { AnnouncementBar } from "@/components/marketing/announcement-bar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { getSiteSettings } from "@/lib/site-settings";

export default async function BookLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <>
      <AnnouncementBar text={settings.announcement} />
      <SiteHeader clientPortalUrl={settings.clientPortalUrl} />
      <main id="main">{children}</main>
      <SiteFooter settings={settings} />
    </>
  );
}
