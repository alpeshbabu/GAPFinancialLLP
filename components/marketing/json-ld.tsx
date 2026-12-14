import { firm } from "@/content/site";
import { about } from "@/content/about";
import { siteUrl } from "@/lib/api";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output with "<" escaped cannot break out of the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function organizationJsonLd(contact: { email: string; phone: string } = { email: firm.email, phone: firm.phone }) {
  return {
    "@context": "https://schema.org",
    "@type": "AccountingService",
    "@id": `${siteUrl()}/#firm`,
    name: firm.legalName,
    url: siteUrl(),
    email: contact.email,
    telephone: contact.phone,
    areaServed: { "@type": "Country", name: "United States" },
    address: {
      "@type": "PostalAddress",
      streetAddress: `${firm.address.street}, ${firm.address.unit}`,
      addressLocality: firm.address.city,
      addressRegion: firm.address.region,
      postalCode: firm.address.postalCode,
      addressCountry: firm.address.country,
    },
    knowsLanguage: about.languages,
    founder: { "@id": `${siteUrl()}/about#principal` },
  };
}

export function personJsonLd() {
  const p = about.principal;
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${siteUrl()}/about#principal`,
    name: p.name,
    honorificSuffix: p.credential,
    jobTitle: p.role,
    worksFor: { "@id": `${siteUrl()}/#firm` },
    alumniOf: { "@type": "CollegeOrUniversity", name: "California State Polytechnic University, Pomona" },
    knowsLanguage: about.languages,
    image: `${siteUrl()}${p.photo}`,
    url: `${siteUrl()}/about`,
  };
}

export function faqJsonLd(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${siteUrl()}${it.href}` })),
  };
}

export function articleJsonLd(a: { title: string; description: string; date: Date; slug: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    datePublished: a.date.toISOString(),
    author: { "@id": `${siteUrl()}/about#principal` },
    publisher: { "@id": `${siteUrl()}/#firm` },
    mainEntityOfPage: `${siteUrl()}/insights/${a.slug}`,
  };
}
