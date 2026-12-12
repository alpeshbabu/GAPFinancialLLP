import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { ReactNode } from "react";
import { cta } from "@/content/site";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { ServiceIcon } from "./icons";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-xs font-semibold uppercase tracking-[0.18em] text-brass-deep", className)}>{children}</p>;
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  id,
  className,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className="mt-3 text-3xl leading-tight text-ink md:text-4xl">
        {title}
      </h2>
      {body && <p className="mt-4 text-lg leading-relaxed text-slate">{body}</p>}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  body,
  children,
  breadcrumb,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  children?: ReactNode;
  breadcrumb?: { label: string; href?: string }[];
}) {
  return (
    <section className="bg-sand">
      <div className="container-content py-14 md:py-20">
        {breadcrumb && <Breadcrumb items={breadcrumb} />}
        {eyebrow && <Eyebrow className="mt-6">{eyebrow}</Eyebrow>}
        <h1 className="mt-3 max-w-3xl text-4xl leading-[1.1] text-ink md:text-5xl">{title}</h1>
        {body && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate md:text-xl">{body}</p>}
        {children}
      </div>
    </section>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? (
              <Link href={it.href} className="hover:text-green">
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function CtaBand({ href = "/book", label = cta.band, heading = cta.bandHeading, body = cta.bandBody }: { href?: string; label?: string; heading?: string; body?: string }) {
  return (
    <section className="bg-ink text-white" aria-labelledby="cta-band-heading">
      <div className="container-content flex flex-col items-start gap-6 py-16 md:flex-row md:items-center md:justify-between md:py-20">
        <div className="max-w-2xl">
          <h2 id="cta-band-heading" className="text-3xl leading-tight md:text-4xl">
            {heading}
          </h2>
          <p className="mt-3 text-lg text-white/80">{body}</p>
        </div>
        <Link href={href} className={buttonVariants({ variant: "inverse", size: "lg" })}>
          {label}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export function ServiceCard({ href, name, summary, icon, cta: ctaText = "Learn more" }: { href: string; name: string; summary: string; icon: string; cta?: string }) {
  return (
    <article className="group relative flex h-full flex-col rounded-[12px] border border-line bg-white p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <span className="inline-flex size-11 items-center justify-center rounded-lg bg-sand text-green">
        <ServiceIcon name={icon} className="size-5" />
      </span>
      <h3 className="mt-5 text-xl leading-snug text-ink">{name}</h3>
      <p className="mt-2 flex-1 text-[15px] leading-relaxed text-slate">{summary}</p>
      <Link href={href} className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-green after:absolute after:inset-0">
        {ctaText}
        <span className="sr-only"> about {name}</span>
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </article>
  );
}

export function CheckList({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn("space-y-3", className)}>
      {items.map((it) => (
        <li key={it} className="flex gap-3 text-[15px] leading-relaxed">
          <Check className="mt-1 size-4 shrink-0 text-green" aria-hidden />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

export function Callout({ children, tone = "sand" }: { children: ReactNode; tone?: "sand" | "warning" }) {
  return (
    <div
      role="note"
      className={cn(
        "rounded-[12px] border-l-4 p-5 text-[15px] leading-relaxed",
        tone === "sand" ? "border-brass bg-sand text-ink" : "border-warning bg-warning-tint text-ink",
      )}
    >
      {children}
    </div>
  );
}
