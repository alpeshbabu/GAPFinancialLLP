"use client";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import type { NavItem } from "@/content/site";
import { buttonVariants } from "@/components/ui/button";

/** Full-screen menu below lg. Radix Dialog traps focus and closes on Escape (US-1.2). */
export function MobileMenu({
  services,
  industries,
  nav,
  ctaLabel,
  clientPortalUrl,
}: {
  services: NavItem[];
  industries: NavItem[];
  nav: NavItem[];
  ctaLabel: string;
  clientPortalUrl?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-sand lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-6" aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content className="fixed inset-0 z-50 overflow-y-auto bg-white" aria-describedby={undefined}>
          <div className="container-content flex h-16 items-center justify-between">
            <Dialog.Title className="font-display text-xl">Menu</Dialog.Title>
            <Dialog.Close className="inline-flex size-11 items-center justify-center rounded-md hover:bg-sand" aria-label="Close menu">
              <X className="size-6" aria-hidden />
            </Dialog.Close>
          </div>
          <nav aria-label="Mobile" className="container-content pb-10">
            <Section title="Services" overview={{ label: "All services", href: "/services" }} links={services} onNavigate={close} />
            <Section title="Industries" overview={{ label: "All industries", href: "/industries" }} links={industries} onNavigate={close} />
            <ul className="mt-6 space-y-1 border-t border-line pt-6">
              {nav.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={close} className="block rounded-md py-3 text-lg text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
              {clientPortalUrl && (
                <li>
                  <a href={clientPortalUrl} className="block rounded-md py-3 text-lg text-ink">
                    Client login
                  </a>
                </li>
              )}
            </ul>
            <Link href="/book" onClick={close} className={buttonVariants({ size: "lg", className: "mt-6 w-full" })}>
              {ctaLabel}
            </Link>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Section({
  title,
  overview,
  links,
  onNavigate,
}: {
  title: string;
  overview: NavItem;
  links: NavItem[];
  onNavigate: () => void;
}) {
  return (
    <div className="mt-4">
      <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-deep">{title}</h2>
      <ul className="mt-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} onClick={onNavigate} className="block rounded-md py-2.5 text-[17px] text-ink">
              {l.label}
            </Link>
          </li>
        ))}
        <li>
          <Link href={overview.href} onClick={onNavigate} className="block py-2.5 text-[15px] font-medium text-green">
            {overview.label} →
          </Link>
        </li>
      </ul>
    </div>
  );
}
