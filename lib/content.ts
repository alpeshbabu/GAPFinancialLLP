import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { slugify } from "@/lib/slugify";
import type { z } from "zod";
import {
  industryFrontmatter,
  insightFrontmatter,
  legalFrontmatter,
  serviceFrontmatter,
  type Industry,
  type InsightFrontmatter,
  type LegalFrontmatter,
  type Service,
} from "@/content/schemas";

const CONTENT = path.join(process.cwd(), "content");

/** Parse + validate a content file. Invalid frontmatter throws → the build fails (T-4). */
export function parseContent<S extends z.ZodType>(schema: S, raw: string, file: string): { data: z.output<S>; body: string } {
  const { data, content } = matter(raw);
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid frontmatter in ${file}:\n${issues}`);
  }
  return { data: parsed.data, body: content };
}

function loadDir<S extends z.ZodType>(dir: string, schema: S) {
  const full = path.join(CONTENT, dir);
  return readdirSync(full)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const { data, body } = parseContent(schema, readFileSync(path.join(full, f), "utf8"), `content/${dir}/${f}`);
      return { file: f.replace(/\.mdx$/, ""), data, body };
    });
}

let servicesCache: Service[] | null = null;
export function getServices(): Service[] {
  servicesCache ??= loadDir("services", serviceFrontmatter)
    .map((x) => x.data)
    .sort((a, b) => a.order - b.order);
  return servicesCache;
}
export function getService(slug: string): Service | undefined {
  return getServices().find((s) => s.slug === slug);
}

let industriesCache: Industry[] | null = null;
export function getIndustries(): Industry[] {
  industriesCache ??= loadDir("industries", industryFrontmatter)
    .map((x) => x.data)
    .sort((a, b) => a.order - b.order);
  return industriesCache;
}
export function getIndustry(slug: string): Industry | undefined {
  return getIndustries().find((s) => s.slug === slug);
}

export type Insight = InsightFrontmatter & { slug: string; readingMinutes: number };

/** Drafts are visible in development only (US-5.1). */
export function includeDrafts(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.SHOW_DRAFTS === "1";
}

export function readingMinutes(body: string): number {
  const words = body.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 225));
}

export function getInsights(opts: { includeDrafts?: boolean } = {}): Insight[] {
  const drafts = opts.includeDrafts ?? includeDrafts();
  return loadDir("insights", insightFrontmatter)
    .filter((x) => drafts || !x.data.draft)
    .map((x) => ({ ...x.data, slug: x.file, readingMinutes: readingMinutes(x.body) }))
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}
export function getInsight(slug: string): Insight | undefined {
  return getInsights().find((i) => i.slug === slug);
}

export type LegalPage = LegalFrontmatter & { slug: string; headings: { id: string; text: string }[] };
export function getLegalPage(slug: string): LegalPage {
  const { data, body } = parseContent(legalFrontmatter, readFileSync(path.join(CONTENT, "legal", `${slug}.mdx`), "utf8"), `content/legal/${slug}.mdx`);
  const headings = [...body.matchAll(/^## (.+)$/gm)].map((m) => ({ text: m[1].trim(), id: slugify(m[1]) }));
  return { ...data, slug, headings };
}

