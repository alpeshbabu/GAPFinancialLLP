/**
 * About page + credential claims (FR-4). DRAFT — reviewed: false.
 * Every claim renders ONLY when approved: true (CLAUDE.md §3.6, R-3).
 * Credentials below are taken from the PRD/functional spec; result claims await principal approval.
 */
export type Claim = { id: string; label: string; detail?: string; approved: boolean };
export type Stat = Claim & { value: string };

export const reviewed = false;

export function visibleClaims<T extends Claim>(claims: T[]): T[] {
  return claims.filter((c) => c.approved);
}

export const about = {
  seo: {
    title: "About GAP Financial — Gayatri Patel, CPA",
    description:
      "Meet Gayatri Patel, CPA: 26 years of experience, including controller and division-finance leadership in manufacturing, now serving small businesses nationwide.",
  },
  hero: {
    eyebrow: "About the firm",
    title: "Controller-level accounting, built for growing businesses.",
    body: "GAP Financial is a California CPA firm that brings the discipline of a corporate finance department to small and mid-sized businesses — without the overhead of building one.",
  },
  story: [
    "Most small businesses get one of two things from their accountant: data entry or a tax return. What they rarely get is what a good controller provides inside a larger company — a close that happens on schedule, reports that explain why margins moved, and someone who sees the tax and cash consequences of a decision before it is made.",
    "GAP Financial was founded to close that gap. Our principal brings 26 years of accounting and finance experience, including finance leadership at a global medical-device manufacturer — running monthly closes, leading an SAP implementation, and building the reporting that division leadership used to run the business. We apply the same methods, scaled to the size of your company.",
    "We work remotely with clients across the United States. You get one accountable advisor from the day your entity is formed through the day you need CFO-level planning.",
  ],
  principal: {
    name: "Gayatri Patel",
    credential: "CPA",
    role: "Principal",
    photo: "/images/gayatri-patel.svg",
    photoAlt: "Portrait of Gayatri Patel, CPA, principal of GAP Financial",
    bio: [
      "Gayatri is a California-licensed CPA with 26 years of accounting and finance experience. At a global medical-device manufacturer, she progressed from Controller to Director of Finance to Division Director of Finance, and served as interim General Manager.",
      "She led the finance workstream of the company's SAP implementation and owned the month-end close, cost accounting, budgeting and division reporting. She holds a B.S. in Accounting from Cal Poly Pomona.",
    ],
  },
  credentials: [
    { id: "cpa", label: "Certified Public Accountant", detail: "Licensed in California", approved: true },
    { id: "degree", label: "B.S. Accounting", detail: "Cal Poly Pomona", approved: true },
    { id: "controller", label: "Controller → Director of Finance → Division Director of Finance", detail: "Global medical-device manufacturer", approved: true },
    { id: "gm", label: "Interim General Manager", detail: "Division leadership role", approved: true },
    { id: "sap", label: "SAP implementation lead", detail: "Finance workstream", approved: true },
  ] satisfies Claim[],
  highlights: [
    { id: "close", value: "5 → 2 days", label: "Month-end close shortened", detail: "Division close cycle", approved: false },
    { id: "wc", value: "95 → 36 days", label: "Working capital cycle improved", detail: "Cash conversion cycle", approved: false },
    { id: "years", value: "26 yrs", label: "Accounting & finance experience", detail: "Including manufacturing leadership", approved: true },
    { id: "erp", value: "SAP", label: "ERP rollout leadership", detail: "Finance workstream lead", approved: true },
  ] satisfies Stat[],
  values: [
    { title: "Numbers you can act on", body: "Every report we send answers a question you actually have. If a number doesn't help you decide something, it doesn't go in the package." },
    { title: "On schedule, every month", body: "A close calendar with dates, owners and a checklist. You'll know when your books will be final — and they will be." },
    { title: "Plain English", body: "We explain what changed and why it matters, without jargon. You should never feel lost in your own financials." },
  ],
  engagement: [
    { title: "Free consultation", body: "A 60-minute video call about where things stand and what you need." },
    { title: "Written proposal", body: "Scope, deliverables, timeline and a fixed monthly fee — no hourly surprises." },
    { title: "Onboarding", body: "Engagement letter, secure document collection, system access and a cleanup plan if your books need one." },
    { title: "Monthly cadence", body: "Close by a set business day, a reporting package, and a standing check-in." },
  ],
  languages: ["English", "Gujarati"],
};
