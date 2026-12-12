import { z } from "zod";

export const SERVICE_SLUGS = [
  "BOOKKEEPING_MONTHLY_CLOSE",
  "PAYROLL",
  "FINANCIAL_STATEMENTS",
  "FRACTIONAL_CFO",
  "TAX_PLANNING_PREPARATION",
  "NEW_ENTITY_SETUP",
  "OTHER",
] as const;
export type ServiceSlugEnum = (typeof SERVICE_SLUGS)[number];

export const REVENUE_BANDS = ["UNDER_500K", "FROM_500K_TO_2M", "FROM_2M_TO_10M", "FROM_10M_TO_50M", "OVER_50M"] as const;
export const ENTITY_TYPES = ["SOLE_PROP", "LLC", "S_CORP", "C_CORP", "PARTNERSHIP", "NONPROFIT", "NOT_FORMED", "INDIVIDUAL"] as const;

export const REVENUE_BAND_LABELS: Record<(typeof REVENUE_BANDS)[number], string> = {
  UNDER_500K: "Under $500K",
  FROM_500K_TO_2M: "$500K – $2M",
  FROM_2M_TO_10M: "$2M – $10M",
  FROM_10M_TO_50M: "$10M – $50M",
  OVER_50M: "Over $50M",
};

export const ENTITY_TYPE_LABELS: Record<(typeof ENTITY_TYPES)[number], string> = {
  SOLE_PROP: "Sole proprietorship",
  LLC: "LLC",
  S_CORP: "S corporation",
  C_CORP: "C corporation",
  PARTNERSHIP: "Partnership",
  NONPROFIT: "Nonprofit",
  NOT_FORMED: "Not formed yet",
  INDIVIDUAL: "Individual (personal taxes)",
};

/** URL slug (content) ↔ enum (DB/API). */
export function serviceEnumFromSlug(slug: string | null | undefined): ServiceSlugEnum | undefined {
  if (!slug) return undefined;
  const e = slug.toUpperCase().replace(/-/g, "_");
  return (SERVICE_SLUGS as readonly string[]).includes(e) ? (e as ServiceSlugEnum) : undefined;
}
export function serviceSlugFromEnum(e: ServiceSlugEnum): string | null {
  return e === "OTHER" ? null : e.toLowerCase().replace(/_/g, "-");
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const nameField = z.string().trim().min(2, "Please enter your name").max(120, "Name is too long");
export const emailField = z
  .string()
  .trim()
  .min(1, "Please enter your email")
  .max(254)
  .email("Please enter a valid email address")
  .transform((v) => v.toLowerCase());
export const phoneField = optionalText(30);
export const companyField = optionalText(160);
export const consentField = z.literal(true, { error: "Please confirm to continue" });
export const honeypotField = z.string().optional();
export { optionalText };
