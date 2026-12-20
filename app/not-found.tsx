import Link from "next/link";
import { ArrowRight, CalendarDays, Home, Layers } from "lucide-react";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = { title: "Page not found | GAP Financial", robots: { index: false } };

const LINKS = [
  { href: "/", label: "Home", body: "Start from the beginning.", Icon: Home },
  { href: "/services", label: "Services", body: "See what we do.", Icon: Layers },
  { href: "/book", label: "Book", body: "Pick a time for a free consultation.", Icon: CalendarDays },
];

export default async function NotFound() {
  const settings = await getSiteSettings();
  return (
    <>
      <SiteHeader clientPortalUrl={settings.clientPortalUrl} />
      <main id="main" className="bg-sand">
        <div className="container-content py-20 md:py-28">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass-deep">404</p>
          <h1 className="mt-3 text-4xl md:text-5xl">We couldn&apos;t find that page</h1>
          <p className="mt-4 max-w-xl text-lg text-slate">The link may be out of date, or the page may have moved. These will get you back on track:</p>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {LINKS.map(({ href, label, body, Icon }) => (
              <li key={href}>
                <Link href={href} className="group flex h-full flex-col rounded-[12px] border border-line bg-white p-6 hover:shadow-md">
                  <Icon className="size-6 text-green" aria-hidden />
                  <span className="mt-4 font-display text-xl text-ink">{label}</span>
                  <span className="mt-1 text-[15px] text-slate">{body}</span>
                  <ArrowRight className="mt-4 size-4 text-green transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
