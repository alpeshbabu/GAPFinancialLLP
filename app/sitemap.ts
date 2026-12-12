import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/api";
import { getIndustries, getServices } from "@/lib/content";
import { listInsights } from "@/lib/insights";

/** Marketing + published insights only. Never /admin or /book/manage (US-11.2). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const core = ["", "/services", "/industries", "/about", "/insights", "/contact", "/book", "/privacy", "/terms", "/disclaimer", "/accessibility"];
  return [
    ...core.map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 })),
    ...getServices().map((s) => ({ url: `${base}/services/${s.slug}`, changeFrequency: "monthly" as const, priority: 0.9 })),
    ...getIndustries().map((i) => ({ url: `${base}/industries/${i.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...(await listInsights({ includeDrafts: false })).map((a) => ({ url: `${base}/insights/${a.slug}`, lastModified: a.date, priority: 0.6 })),
  ];
}
