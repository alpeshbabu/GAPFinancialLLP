/**
 * Global site copy: firm info, navigation, footer, booking copy.
 * DRAFT — reviewed: false. Every statement here needs principal approval before launch (NFR-9, R-3).
 */
import type { ServiceSlugEnum } from "@/lib/validation/common";

export const reviewed = false;

export const firm = {
  name: "GAP Financial",
  legalName: "GAP Financial LLP", // A1 — confirm CBA registration (R-3)
  tagline: "CPA · Controller-level expertise",
  email: "support@gapfllp.com",
  phone: "(909) 223-4644",
  phoneHref: "tel:+19092234644",
  // Q4 resolved 2026-12-13: business address published on the site, in structured data and in email footers.
  address: {
    unit: "Suite 2A",
    street: "1101 N Mattis Ave",
    city: "Champaign",
    region: "IL",
    postalCode: "61821",
    country: "US",
  },
  /** Address on two lines, for the footer and contact page. */
  addressLines: ["Suite 2A, 1101 N Mattis Ave", "Champaign, IL 61821"],
  /** Address on one line, for emails and plain text. */
  addressText: "Suite 2A, 1101 N Mattis Ave, Champaign, IL 61821",
  location: "Champaign, IL",
  serviceArea: "Serving clients nationwide, remotely",
  hours: "Mon–Fri, 9:00 AM – 5:00 PM Pacific",
  replyPromise: "We reply within one business day.",
  licensingStatement:
    "Certified Public Accountants · Licensed by the California Board of Accountancy", // exact text pending principal approval
  principal: "Gayatri Patel, CPA",
};

export type NavItem = { label: string; href: string };

export const services: { slug: string; enum: ServiceSlugEnum; name: string; short: string }[] = [
  { slug: "bookkeeping-monthly-close", enum: "BOOKKEEPING_MONTHLY_CLOSE", name: "Bookkeeping & Monthly Close", short: "Bookkeeping" },
  { slug: "payroll", enum: "PAYROLL", name: "Payroll", short: "Payroll" },
  { slug: "financial-statements", enum: "FINANCIAL_STATEMENTS", name: "P&L & Financial Statement Development", short: "Financial Statements" },
  { slug: "fractional-cfo", enum: "FRACTIONAL_CFO", name: "Controller & Fractional CFO", short: "Fractional CFO" },
  { slug: "tax-planning-preparation", enum: "TAX_PLANNING_PREPARATION", name: "Tax Planning & Preparation", short: "Tax" },
  { slug: "new-entity-setup", enum: "NEW_ENTITY_SETUP", name: "New Entity Setup", short: "Entity Setup" },
];

export const industries: { slug: string; name: string }[] = [
  { slug: "manufacturing", name: "Manufacturing" },
  { slug: "construction", name: "Construction" },
  { slug: "real-estate", name: "Real Estate & Property Management" },
  { slug: "retail-ecommerce", name: "Retail & E-commerce" },
  { slug: "healthcare-practices", name: "Healthcare Practices" },
  { slug: "nonprofit", name: "Nonprofit" },
  { slug: "hospitality", name: "Hospitality" },
];

export const serviceLabel = (e: ServiceSlugEnum): string =>
  e === "OTHER" ? "Something else" : (services.find((s) => s.enum === e)?.name ?? e);

export const mainNav: NavItem[] = [
  { label: "About", href: "/about" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
];

export const companyLinks: NavItem[] = [
  { label: "About", href: "/about" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
  { label: "Book a consultation", href: "/book" },
];

export const legalLinks: NavItem[] = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Disclaimer", href: "/disclaimer" },
  { label: "Accessibility", href: "/accessibility" },
];

export const cta = {
  primary: "Book a free consultation",
  header: "Book a consultation",
  band: "Book a free 1-hour consultation",
  bandHeading: "Let's look at your numbers together.",
  bandBody: "One hour, no obligation. You'll leave with a clear picture of what your books, taxes and reporting need next.",
  meta: "Free · 60 minutes · Video call",
};

export const sensitiveNotice =
  "Please don't include Social Security numbers, tax ID numbers, or bank or card account numbers. We'll collect documents securely after engagement.";

export const booking = {
  title: "Book a free consultation",
  meta: "60 minutes · Video call · No obligation",
  advisorName: "Gayatri Patel, CPA",
  advisorRole: "Principal",
  expect: [
    "A walkthrough of where your books, payroll and taxes stand today",
    "Straight answers on what needs fixing first, and why",
    "A clear proposal afterwards — scope and a fixed monthly fee",
  ],
  slotTakenMessage: "Sorry — that time was just booked. Please choose another.",
  emptyDay: "No times available this day — try another date.",
  emptyHorizon: "No openings in the next 30 days.",
};

/** /book/requested and the "request received" email: a booking is a request until the firm confirms it (FR-9). */
export const bookingRequested = {
  title: "Request received",
  body: "Our team will confirm your consultation shortly. You'll get an email with the calendar invite, the video link and who you'll be meeting as soon as it's confirmed.",
  emailBody: "Our team will confirm it shortly. You'll get another email with the calendar invite, the video link and who you'll be meeting once it's confirmed.",
  manageHint: "Need to change or withdraw the request? Use the link in the email we just sent you.",
};

/** "What to prepare" per service — used on /book/requested and in confirmation emails. */
export const prepareByService: Record<ServiceSlugEnum, string[]> = {
  BOOKKEEPING_MONTHLY_CLOSE: [
    "Which accounting system you use (QuickBooks Online, Xero, other) and who keeps it today",
    "Roughly how many bank, credit-card and loan accounts the business has",
    "When your books were last reconciled and closed",
  ],
  PAYROLL: [
    "Your current payroll provider and pay frequency",
    "Headcount and the states your employees work in",
    "Any payroll tax notices you've received (summarize — don't send documents)",
  ],
  FINANCIAL_STATEMENTS: [
    "Who reads your financials today (you, a lender, investors, a board)",
    "The decisions you wish your reports helped you make",
    "Whether you track results by location, job, product line or department",
  ],
  FRACTIONAL_CFO: [
    "Your top 2–3 financial questions for the next 12 months",
    "Your current cash position trend and any lender covenants",
    "Systems you use for accounting, inventory and planning",
  ],
  TAX_PLANNING_PREPARATION: [
    "Your entity type and the returns you filed last year",
    "Major changes this year (new business, property, hires, a sale)",
    "Any IRS or FTB notices you've received (summarize — don't send documents)",
  ],
  NEW_ENTITY_SETUP: [
    "A short description of the business and who the owners are",
    "Expected first-year revenue and whether you'll have employees",
    "Whether you're already working with an attorney",
  ],
  OTHER: [
    "A short description of your business or situation",
    "The question you most want answered on the call",
  ],
};
