import { z } from "zod";

const seo = z.object({
  title: z.string().min(10).max(70),
  description: z.string().min(50).max(170),
});

export const SERVICE_SLUG_LIST = [
  "bookkeeping-monthly-close",
  "payroll",
  "financial-statements",
  "fractional-cfo",
  "tax-planning-preparation",
  "new-entity-setup",
] as const;
export const INDUSTRY_SLUG_LIST = [
  "manufacturing",
  "construction",
  "real-estate",
  "retail-ecommerce",
  "healthcare-practices",
  "nonprofit",
  "hospitality",
] as const;

export const serviceFrontmatter = z.object({
  slug: z.enum(SERVICE_SLUG_LIST),
  title: z.string().min(3),
  summary: z.string().min(20).max(200),
  outcome: z.string().min(20).max(240),
  icon: z.string(),
  order: z.number().int(),
  whoFor: z.array(z.string()).min(3).max(5),
  included: z.array(z.object({ group: z.string(), items: z.array(z.string()).min(1) })).min(1),
  process: z.array(z.object({ title: z.string(), body: z.string(), cadence: z.string().optional() })).min(3),
  deliverables: z.array(z.string()).min(3),
  tools: z.array(z.string()).min(2),
  scopeNote: z.string().optional(),
  faq: z.array(z.object({ q: z.string(), a: z.string() })).min(4).max(6),
  relatedServices: z.array(z.enum(SERVICE_SLUG_LIST)).min(2).max(3),
  relatedIndustries: z.array(z.enum(INDUSTRY_SLUG_LIST)).default([]),
  seo,
  reviewed: z.boolean(),
});
export type Service = z.infer<typeof serviceFrontmatter>;

export const industryFrontmatter = z.object({
  slug: z.enum(INDUSTRY_SLUG_LIST),
  name: z.string(),
  summary: z.string().min(20).max(200),
  order: z.number().int(),
  challenges: z.array(z.object({ title: z.string(), body: z.string() })).min(4).max(6),
  howWeHelp: z.array(z.object({ service: z.enum(SERVICE_SLUG_LIST), body: z.string() })).min(2),
  kpis: z.array(z.object({ name: z.string(), body: z.string() })).min(3),
  relatedServices: z.array(z.enum(SERVICE_SLUG_LIST)).min(2),
  seo,
  reviewed: z.boolean(),
});
export type Industry = z.infer<typeof industryFrontmatter>;

export const INSIGHT_CATEGORIES = ["tax", "bookkeeping", "payroll", "cfo-strategy", "business-setup"] as const;
export const INSIGHT_CATEGORY_LABELS: Record<(typeof INSIGHT_CATEGORIES)[number], string> = {
  tax: "Tax",
  bookkeeping: "Bookkeeping",
  payroll: "Payroll",
  "cfo-strategy": "CFO Strategy",
  "business-setup": "Business Setup",
};

export const insightFrontmatter = z.object({
  title: z.string().min(10),
  description: z.string().min(50).max(170),
  date: z.coerce.date(),
  category: z.enum(INSIGHT_CATEGORIES),
  relatedServices: z.array(z.enum(SERVICE_SLUG_LIST)).min(1),
  draft: z.boolean(),
});
export type InsightFrontmatter = z.infer<typeof insightFrontmatter>;

export const legalFrontmatter = z.object({
  title: z.string(),
  description: z.string().min(50).max(170),
  updated: z.coerce.date(),
  requiresReview: z.boolean(),
});
export type LegalFrontmatter = z.infer<typeof legalFrontmatter>;
