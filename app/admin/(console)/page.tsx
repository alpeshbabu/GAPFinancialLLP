import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarDays, Clock, Inbox, Users } from "lucide-react";
import { EmptyState, PageHeader, Panel } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { serviceLabel } from "@/content/site";
import { currentAdmin } from "@/lib/admin-session";
import { getSettings } from "@/lib/booking/service";
import { clientIdsByEmail } from "@/lib/clients";
import { prisma } from "@/lib/db";
import { formatDateShort, formatTime, timeZoneAbbr } from "@/lib/format";
import { clientScope, isOwner } from "@/lib/permissions";
import { ACTIVITY_TYPE_LABELS } from "@/lib/validation/portal";

export default async function AdminOverviewPage() {
  const admin = await currentAdmin();
  const now = new Date();
  const weekOut = new Date(now.getTime() + 7 * 86_400_000);
  const scope = clientScope(admin);
  const [settings, upcoming, upcomingCount, newInquiries, latestInquiries, clientCounts, failedEmails, activity] = await Promise.all([
    getSettings(),
    prisma.booking.findMany({ where: { status: { in: ["PENDING", "CONFIRMED"] }, slotStart: { gte: now, lt: weekOut } }, orderBy: { slotStart: "asc" }, take: 8 }),
    prisma.booking.count({ where: { status: { in: ["PENDING", "CONFIRMED"] }, slotStart: { gte: now } } }),
    prisma.inquiry.count({ where: { status: "NEW" } }),
    prisma.inquiry.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.client.groupBy({ by: ["status"], where: scope, _count: true }),
    prisma.booking.count({ where: { emailStatus: "FAILED", status: { in: ["PENDING", "CONFIRMED"] }, slotStart: { gte: now } } }),
    prisma.clientActivity.findMany({
      where: { client: scope },
      orderBy: { occurredAt: "desc" },
      take: 6,
      include: { client: { select: { id: true, name: true } }, author: { select: { name: true } } },
    }),
  ]);
  const tz = settings.timezone;
  const count = (s: string) => clientCounts.find((c) => c.status === s)?._count ?? 0;
  const linked = await clientIdsByEmail(upcoming.map((b) => b.email));
  const pendingCount = await prisma.booking.count({ where: { status: "PENDING" } });

  const stats = [
    { label: "Awaiting confirmation", value: pendingCount, href: "/admin/bookings?scope=requests", Icon: Clock },
    { label: "Upcoming appointments", value: upcomingCount, href: "/admin/bookings", Icon: CalendarDays },
    { label: "New inquiries", value: newInquiries, href: "/admin/inquiries", Icon: Inbox },
    { label: isOwner(admin) ? "Active clients" : "My active clients", value: count("ACTIVE"), href: "/admin/clients?status=ACTIVE", Icon: Users },
    { label: "Prospects", value: count("PROSPECT"), href: "/admin/clients?status=PROSPECT", Icon: Users },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title={`Good to see you, ${admin.name.split(" ")[0]}`} description="Here's what needs attention across appointments, inquiries and clients." />

      {pendingCount > 0 && (
        <Link href="/admin/bookings?scope=requests" className="flex items-center gap-3 rounded-[12px] border border-warning/40 bg-warning-tint p-4 text-sm text-ink" data-testid="pending-banner">
          <Clock className="size-5 text-warning" aria-hidden />
          {pendingCount} consultation {pendingCount === 1 ? "request is" : "requests are"} waiting for your confirmation.
          <ArrowRight className="ml-auto size-4" aria-hidden />
        </Link>
      )}

      {failedEmails > 0 && (
        <Link href="/admin/communications?tab=delivery" className="flex items-center gap-3 rounded-[12px] border border-warning/40 bg-warning-tint p-4 text-sm text-ink">
          <AlertTriangle className="size-5 text-warning" aria-hidden />
          {failedEmails} upcoming {failedEmails === 1 ? "booking has" : "bookings have"} a failed client email. Contact the client directly.
          <ArrowRight className="ml-auto size-4" aria-hidden />
        </Link>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="overview-stats">
        {stats.map(({ label, value, href, Icon }) => (
          <li key={label}>
            <Link href={href} className="block rounded-[12px] border border-line bg-white p-5 transition-colors hover:border-green">
              <div className="flex items-center justify-between text-sm text-slate">
                {label}
                <Icon className="size-4" aria-hidden />
              </div>
              <p className="mt-3 font-display text-4xl text-ink">{value}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Panel title="Next 7 days" action={<Link href="/admin/bookings" className="text-sm font-medium text-green">All bookings</Link>}>
          {upcoming.length === 0 ? (
            <EmptyState>No appointments in the next 7 days.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                  <div className="w-36 shrink-0 text-sm">
                    <p className="font-medium text-ink">{formatDateShort(b.slotStart, tz)}</p>
                    <p className="text-slate">
                      {formatTime(b.slotStart, tz)} {timeZoneAbbr(tz, b.slotStart)}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">
                      {linked[b.email] ? (
                        <Link href={`/admin/clients/${linked[b.email]}`} className="hover:text-green">
                          {b.name}
                        </Link>
                      ) : (
                        b.name
                      )}
                    </p>
                    <p className="truncate text-sm text-slate">{serviceLabel(b.serviceInterest)}</p>
                  </div>
                  <Link href={`/admin/bookings?id=${b.id}`} className="text-sm font-medium text-green">
                    Details
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="New inquiries" action={<Link href="/admin/inquiries" className="text-sm font-medium text-green">Open inbox</Link>}>
            {latestInquiries.length === 0 ? (
              <p className="text-sm text-slate">You&apos;re all caught up.</p>
            ) : (
              <ul className="space-y-3">
                {latestInquiries.map((i) => (
                  <li key={i.id} className="text-sm">
                    <p className="font-medium text-ink">{i.name}</p>
                    <p className="text-slate">
                      {serviceLabel(i.serviceInterest)} · {formatDateShort(i.createdAt, tz)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Recent client activity" action={<Link href="/admin/communications?tab=activity" className="text-sm font-medium text-green">View all</Link>}>
            {activity.length === 0 ? (
              <p className="text-sm text-slate">Notes, calls and meetings you log on a client appear here.</p>
            ) : (
              <ul className="space-y-3">
                {activity.map((a) => (
                  <li key={a.id} className="text-sm">
                    <p className="flex items-center gap-2">
                      <Badge tone="neutral">{ACTIVITY_TYPE_LABELS[a.type]}</Badge>
                      <Link href={`/admin/clients/${a.client.id}`} className="font-medium text-ink hover:text-green">
                        {a.client.name}
                      </Link>
                    </p>
                    <p className="mt-1 line-clamp-2 text-slate">{a.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
