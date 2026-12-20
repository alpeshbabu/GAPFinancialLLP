import Link from "next/link";
import { cta, industries, mainNav, services } from "@/content/site";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NavDropdown } from "./nav-dropdown";

export function SiteHeader({ clientPortalUrl }: { clientPortalUrl?: string | null }) {
  const serviceLinks = services.map((s) => ({ label: s.name, href: `/services/${s.slug}` }));
  const industryLinks = industries.map((i) => ({ label: i.name, href: `/industries/${i.slug}` }));
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container-content flex h-16 items-center justify-between gap-6 lg:h-[72px]">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            <li>
              <NavDropdown label="Services" overviewHref="/services" overviewLabel="All services" links={serviceLinks} />
            </li>
            <li>
              <NavDropdown label="Industries" overviewHref="/industries" overviewLabel="All industries" links={industryLinks} />
            </li>
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="rounded-md px-3 py-2 text-[15px] text-ink hover:text-green">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          {clientPortalUrl && (
            <a href={clientPortalUrl} className="hidden rounded-md px-3 py-2 font-display text-[15px] text-ink hover:text-green lg:inline-flex" data-testid="client-login">
              Client login
            </a>
          )}
          <Link href="/book" className={buttonVariants({ className: "hidden font-display lg:inline-flex" })}>
            {cta.header}
          </Link>
          <MobileMenu services={serviceLinks} industries={industryLinks} nav={mainNav} ctaLabel={cta.header} clientPortalUrl={clientPortalUrl} />
        </div>
      </div>
    </header>
  );
}
