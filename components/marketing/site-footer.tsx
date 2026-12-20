import Link from "next/link";
import { companyLinks, firm, industries, legalLinks, services } from "@/content/site";
import type { PublicSiteSettings } from "@/lib/site-settings";
import { Logo } from "./logo";

export function SiteFooter({ settings }: { settings: PublicSiteSettings }) {
  const year = 2026; // static build; update annually or derive at build
  return (
    <footer className="bg-ink text-white/85" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="container-content grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <Logo inverse />
          <p className="mt-4 text-sm leading-relaxed text-white/75">{firm.serviceArea}.</p>
          <address className="mt-4 text-sm not-italic leading-relaxed text-white/75" data-testid="footer-address">
            {firm.addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <p className="mt-3 flex flex-col items-start text-sm">
            <a href={`mailto:${settings.email}`} className="inline-block py-1 hover:text-white">
              {settings.email}
            </a>
            <a href={settings.phoneHref} className="inline-block py-1 hover:text-white">
              {settings.phone}
            </a>
          </p>
        </div>
        <FooterList title="Services" links={services.map((s) => ({ label: s.name, href: `/services/${s.slug}` }))} />
        <FooterList title="Industries" links={industries.map((i) => ({ label: i.name, href: `/industries/${i.slug}` }))} />
        <FooterList title="Company" links={companyLinks} />
        <FooterList title="Legal" links={legalLinks} label="Legal" />
      </div>
      <div className="border-t border-white/15">
        <div className="container-content flex flex-col gap-2 py-6 text-sm text-white/75 md:flex-row md:items-center md:justify-between">
          <p data-testid="licensing-statement">
            © {year} {firm.legalName} · {firm.licensingStatement}
          </p>
          <p>{firm.location}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterList({ title, links, label }: { title: string; links: { label: string; href: string }[]; label?: string }) {
  return (
    <nav aria-label={label ?? title}>
      <h3 className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-brass">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-block py-0.5 hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
