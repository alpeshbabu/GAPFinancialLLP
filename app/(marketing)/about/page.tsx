import type { Metadata } from "next";
import Image from "next/image";
import { Award, GraduationCap, Briefcase, Users, Cpu } from "lucide-react";
import { about, visibleClaims } from "@/content/about";
import { CtaBand, Eyebrow, PageHero } from "@/components/marketing/blocks";
import { JsonLd, personJsonLd } from "@/components/marketing/json-ld";

export const metadata: Metadata = {
  title: about.seo.title,
  description: about.seo.description,
  alternates: { canonical: "/about" },
};

const CRED_ICONS = { cpa: Award, degree: GraduationCap, controller: Briefcase, gm: Users, sap: Cpu } as const;

export default function AboutPage() {
  const p = about.principal;
  const credentials = visibleClaims(about.credentials);
  const highlights = visibleClaims(about.highlights);

  return (
    <>
      <PageHero breadcrumb={[{ label: "Home", href: "/" }, { label: "About" }]} eyebrow={about.hero.eyebrow} title={about.hero.title} body={about.hero.body} />

      <section className="section" aria-labelledby="principal-h">
        <div className="container-content grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Image
              src={p.photo}
              alt={p.photoAlt}
              width={480}
              height={600}
              className="w-full max-w-md rounded-[12px] border border-line object-cover"
              priority
              unoptimized={p.photo.endsWith(".svg")}
            />
          </div>
          <div className="lg:col-span-7">
            <Eyebrow>{p.role}</Eyebrow>
            <h2 id="principal-h" className="mt-3 text-4xl" data-testid="principal-name">
              {p.name}, {p.credential}
            </h2>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-ink" data-testid="principal-bio">
              {p.bio.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
            <div className="mt-10 space-y-4 text-[17px] leading-relaxed text-slate">
              {about.story.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {credentials.length > 0 && (
        <section className="section bg-sand" aria-labelledby="cred-h">
          <div className="container-content">
            <h2 id="cred-h" className="text-3xl">Credentials</h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3" data-testid="credentials-list">
              {credentials.map((c) => {
                const Icon = CRED_ICONS[c.id as keyof typeof CRED_ICONS] ?? Award;
                return (
                  <li key={c.id} className="flex gap-4 rounded-[12px] bg-white p-5">
                    <Icon className="mt-0.5 size-5 shrink-0 text-green" aria-hidden />
                    <div>
                      <p className="font-medium text-ink">{c.label}</p>
                      {c.detail && <p className="mt-1 text-sm text-slate">{c.detail}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {highlights.length > 0 && (
        <section className="section" aria-labelledby="hl-h">
          <div className="container-content">
            <h2 id="hl-h" className="text-3xl">Career highlights</h2>
            <dl className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" data-testid="career-highlights">
              {highlights.map((h) => (
                <div key={h.id} className="rounded-[12px] border border-line p-6">
                  <dt className="text-sm text-slate">{h.label}</dt>
                  <dd className="tabular mt-2 font-display text-3xl text-brass-deep">{h.value}</dd>
                  {h.detail && <dd className="mt-1 text-sm text-slate">{h.detail}</dd>}
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      <section className="section bg-sand" aria-labelledby="values-h">
        <div className="container-content">
          <h2 id="values-h" className="text-3xl">Our approach</h2>
          <ul className="mt-8 grid gap-8 md:grid-cols-3">
            {about.values.map((v) => (
              <li key={v.title} className="border-t border-brass/60 pt-5">
                <h3 className="text-xl">{v.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate">{v.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="eng-h">
        <div className="container-content grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 id="eng-h" className="text-3xl">What working with us looks like</h2>
            <ol className="mt-8 space-y-6">
              {about.engagement.map((s, i) => (
                <li key={s.title} className="flex gap-5">
                  <span className="tabular flex size-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-white">{i + 1}</span>
                  <div>
                    <h3 className="text-lg">{s.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-slate">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-4">
            <div className="rounded-[12px] bg-sand p-6">
              <h2 className="text-xl">Languages</h2>
              <p className="mt-2 text-[15px] text-slate">Consultations available in {about.languages.join(" and ")}.</p>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
      <JsonLd data={personJsonLd()} />
    </>
  );
}
