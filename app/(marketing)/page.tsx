import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { about, visibleClaims } from "@/content/about";
import { home } from "@/content/home";
import { cta, firm } from "@/content/site";
import { INSIGHT_CATEGORY_LABELS } from "@/content/schemas";
import { CtaBand, Eyebrow, SectionHeading, ServiceCard } from "@/components/marketing/blocks";
import { HeroIllustration } from "@/components/marketing/hero-illustration";
import { IndustryIcon } from "@/components/marketing/icons";
import { Reveal } from "@/components/marketing/reveal";
import { buttonVariants } from "@/components/ui/button";
import { getIndustries, getServices } from "@/lib/content";
import { listInsights } from "@/lib/insights";

export default async function HomePage() {
  const services = getServices();
  const industries = getIndustries();
  const insights = (await listInsights()).slice(0, 3);
  const stats = visibleClaims(about.highlights);
  const credentialChips = visibleClaims(about.credentials).slice(0, 2);

  return (
    <>
      {/* Hero */}
      <section className="bg-sand">
        <div className="container-content grid items-center gap-12 py-14 md:py-20 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-ink">
              <span className="font-display text-base font-semibold text-green">{firm.name}</span>
              <span className="mx-2 text-brass" aria-hidden>
                ·
              </span>
              <span className="uppercase tracking-[0.16em] text-brass-deep">{home.hero.eyebrow}</span>
            </p>
            <h1 className="mt-5 text-[2.6rem] leading-[1.05] text-ink sm:text-5xl lg:text-6xl">{home.hero.title}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate md:text-xl">{home.hero.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/book" className={buttonVariants({ size: "lg" })}>
                {cta.primary}
              </Link>
              <Link href="/services" className={buttonVariants({ variant: "outline", size: "lg" })}>
                {home.hero.secondary}
              </Link>
            </div>
            <p className="mt-4 text-sm text-slate">{cta.meta}</p>
          </div>
          <div className="lg:col-span-5">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Credentials strip — approved claims only */}
      {(stats.length > 0 || credentialChips.length > 0) && (
        <section aria-label="Credentials" className="border-b border-line bg-white">
          <dl className="container-content grid grid-cols-2 gap-6 py-10 md:grid-cols-4">
            {credentialChips.slice(0, 1).map((c) => (
              <div key={c.id}>
                <dt className="sr-only">Credential</dt>
                <dd className="tabular font-display text-2xl text-brass-deep md:text-3xl">CPA</dd>
                <dd className="mt-1 text-sm text-slate">{c.detail}</dd>
              </div>
            ))}
            {stats.map((s) => (
              <div key={s.id}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="tabular font-display text-2xl text-brass-deep md:text-3xl">{s.value}</dd>
                <dd className="mt-1 text-sm text-slate">{s.label}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Services grid */}
      <section className="section" aria-labelledby="services-heading" id="services">
        <div className="container-content">
          <SectionHeading id="services-heading" {...home.servicesIntro} />
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="service-cards">
            {services.map((s) => (
              <li key={s.slug}>
                <Reveal className="h-full">
                  <ServiceCard href={`/services/${s.slug}`} name={s.title} summary={s.summary} icon={s.icon} />
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Why GAP */}
      <section className="section bg-sand" aria-labelledby="why-heading">
        <div className="container-content grid gap-12 lg:grid-cols-2">
          <SectionHeading id="why-heading" eyebrow={home.why.eyebrow} title={home.why.title} body={home.why.body} />
          <ul className="grid gap-6 sm:grid-cols-2">
            {home.why.points.map((p) => (
              <li key={p.title} className="border-t border-brass/60 pt-5">
                <h3 className="text-lg text-ink">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Industries strip */}
      <section className="section" aria-labelledby="industries-heading">
        <div className="container-content">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading id="industries-heading" {...home.industriesIntro} />
            <Link href="/industries" className="inline-flex items-center gap-1.5 font-medium text-green">
              All industries <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="-mx-4 mt-10 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
            {industries.map((i) => (
              <li key={i.slug} className="snap-start">
                <Link
                  href={`/industries/${i.slug}`}
                  className="flex min-h-12 items-center gap-2.5 whitespace-nowrap rounded-full border border-line bg-white px-5 text-[15px] text-ink hover:border-green hover:text-green"
                >
                  <IndustryIcon slug={i.slug} className="size-4 text-green" />
                  {i.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How we work */}
      <section className="section bg-sand" aria-labelledby="process-heading">
        <div className="container-content">
          <SectionHeading id="process-heading" eyebrow={home.process.eyebrow} title={home.process.title} />
          <ol className="mt-12 grid gap-8 md:grid-cols-4">
            {home.process.steps.map((s, i) => (
              <li key={s.title} className="relative border-l-2 border-brass/60 pl-5 md:border-l-0 md:border-t-2 md:pl-0 md:pt-6">
                <span className="tabular font-display text-3xl text-brass-deep">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-xl text-ink">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Latest insights — hidden when none are published */}
      {insights.length > 0 && (
        <section className="section" aria-labelledby="insights-heading">
          <div className="container-content">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading id="insights-heading" {...home.insightsIntro} />
              <Link href="/insights" className="inline-flex items-center gap-1.5 font-medium text-green">
                All insights <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="mt-10 grid gap-5 md:grid-cols-3">
              {insights.map((a) => (
                <li key={a.slug}>
                  <article className="relative h-full rounded-[12px] border border-line p-6 hover:shadow-md">
                    <Eyebrow>{INSIGHT_CATEGORY_LABELS[a.category]}</Eyebrow>
                    <h3 className="mt-3 text-xl leading-snug">
                      <Link href={`/insights/${a.slug}`} className="after:absolute after:inset-0 hover:text-green">
                        {a.title}
                      </Link>
                    </h3>
                    <p className="mt-3 text-sm text-slate">{a.readingMinutes} min read</p>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CtaBand />
    </>
  );
}
