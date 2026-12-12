import Link from "next/link";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { serviceLabel } from "@/content/site";
import { currentAdmin } from "@/lib/admin-session";
import { getSettings } from "@/lib/booking/service";
import { cn } from "@/lib/cn";
import { prisma } from "@/lib/db";
import { formatDateShort, formatTime, timeZoneAbbr } from "@/lib/format";
import { clientScope } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/site-settings";
import { ACTIVITY_TYPE_LABELS, ACTIVITY_TYPES } from "@/lib/validation/portal";

const TABS = [
  { value: "activity", label: "Client activity" },
  { value: "delivery", label: "Email delivery issues" },
] as const;

export default async function CommunicationsPage({ searchParams }: PageProps<"/admin/communications">) {
  const admin = await currentAdmin();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.value === sp.tab)?.value ?? "activity";
  const type = ACTIVITY_TYPES.find((t) => t === sp.type);
  const [settings, site] = await Promise.all([getSettings(), getSiteSettings()]);
  const tz = settings.timezone;
  const when = (d: Date) => `${formatDateShort(d, tz)}, ${formatTime(d, tz)} ${timeZoneAbbr(tz, d)}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Communications"
        description="Calls, emails, meetings and notes logged across clients, plus any automated emails that failed to send."
        actions={
          site.clientPortalUrl ? (
            <a href={site.clientPortalUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
              Client portal messages
              <ExternalLink className="size-4" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : undefined
        }
      />
      <nav aria-label="Communication views" className="flex w-fit gap-1 rounded-lg bg-white p-1">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={`/admin/communications?tab=${t.value}`}
            aria-current={t.value === tab ? "page" : undefined}
            className={cn("rounded-md px-4 py-2 text-sm", t.value === tab ? "bg-ink text-white" : "text-slate hover:text-ink")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === "activity" ? <ActivityTab admin={admin} type={type} when={when} /> : <DeliveryTab when={when} />}
    </div>
  );
}

async function ActivityTab({
  admin,
  type,
  when,
}: {
  admin: Awaited<ReturnType<typeof currentAdmin>>;
  type?: (typeof ACTIVITY_TYPES)[number];
  when: (d: Date) => string;
}) {
  const rows = await prisma.clientActivity.findMany({
    where: { client: clientScope(admin), ...(type ? { type } : {}) },
    orderBy: { occurredAt: "desc" },
    take: 200,
    include: { client: { select: { id: true, name: true } }, author: { select: { name: true } } },
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm" aria-label="Filter by type">
        {[undefined, ...ACTIVITY_TYPES].map((t) => (
          <Link
            key={t ?? "all"}
            href={`/admin/communications?tab=activity${t ? `&type=${t}` : ""}`}
            aria-current={t === type ? "true" : undefined}
            className={cn("rounded-full border px-3 py-1", t === type ? "border-ink bg-ink text-white" : "border-line bg-white text-slate hover:text-ink")}
          >
            {t ? ACTIVITY_TYPE_LABELS[t] : "All"}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState>Nothing logged yet. Open a client and use “Log activity” after a call, email or meeting.</EmptyState>
      ) : (
        <ul className="divide-y divide-line rounded-[12px] border border-line bg-white" data-testid="activity-feed">
          {rows.map((a) => (
            <li key={a.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="flex items-center gap-2">
                  <Badge tone="neutral">{ACTIVITY_TYPE_LABELS[a.type]}</Badge>
                  <Link href={`/admin/clients/${a.client.id}`} className="font-medium text-ink hover:text-green">
                    {a.client.name}
                  </Link>
                </p>
                <time dateTime={a.occurredAt.toISOString()} className="text-xs text-slate">
                  {when(a.occurredAt)}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{a.body}</p>
              {a.author && <p className="mt-1 text-xs text-slate">Logged by {a.author.name}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

async function DeliveryTab({ when }: { when: (d: Date) => string }) {
  const [bookings, inquiries] = await Promise.all([
    prisma.booking.findMany({ where: { emailStatus: "FAILED" }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.inquiry.findMany({ where: { emailStatus: "FAILED" }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  const rows = [
    ...bookings.map((b) => ({
      id: b.id,
      at: b.createdAt,
      kind: "Booking confirmation",
      who: b.name,
      email: b.email,
      detail: `${serviceLabel(b.serviceInterest)} · consultation ${when(b.slotStart)}`,
      href: `/admin/bookings?id=${b.id}&scope=${b.status === "CANCELLED" ? "cancelled" : "upcoming"}`,
    })),
    ...inquiries.map((i) => ({
      id: i.id,
      at: i.createdAt,
      kind: "Inquiry notification to the firm",
      who: i.name,
      email: i.email,
      detail: serviceLabel(i.serviceInterest),
      href: "/admin/inquiries",
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  if (rows.length === 0) return <EmptyState>No delivery problems. Every automated email went out.</EmptyState>;
  return (
    <ul className="divide-y divide-line rounded-[12px] border border-line bg-white" data-testid="delivery-issues">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-4 p-5 text-sm">
          <AlertTriangle className="size-5 shrink-0 text-warning" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-ink">
              {r.kind}: {r.who}
            </p>
            <p className="text-slate">
              <a href={`mailto:${r.email}`} className="text-green underline">
                {r.email}
              </a>{" "}
              · {r.detail} · failed {when(r.at)}
            </p>
          </div>
          <Link href={r.href} className="font-medium text-green">
            Open
          </Link>
        </li>
      ))}
    </ul>
  );
}
