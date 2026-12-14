import Link from "next/link";
import { BookingsTable } from "@/components/admin/bookings-table";
import { toAdminBooking } from "@/lib/admin-api";
import { listAdminBookings, pendingRequestCount, type BookingScope } from "@/lib/admin-queries";
import { currentAdmin } from "@/lib/admin-session";
import { getSettings } from "@/lib/booking/service";
import { assignableMembers, memberLabel } from "@/lib/booking/team";
import { clientIdsByEmail } from "@/lib/clients";
import { cn } from "@/lib/cn";

const TABS: { scope: BookingScope; label: string }[] = [
  { scope: "requests", label: "Requests" },
  { scope: "upcoming", label: "Upcoming" },
  { scope: "past", label: "Past" },
  { scope: "cancelled", label: "Cancelled" },
];

export default async function AdminBookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  const sp = await searchParams;
  const scope = (TABS.find((t) => t.scope === sp.scope)?.scope ?? "upcoming") as BookingScope;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 120) : undefined;
  const now = new Date();
  const [rows, settings, pending, team, admin] = await Promise.all([listAdminBookings({ scope, q }, now), getSettings(), pendingRequestCount(), assignableMembers(), currentAdmin()]);
  const [bookings, clientIds] = await Promise.all([Promise.all(rows.map((b) => toAdminBooking(b, now))), clientIdsByEmail(rows.map((b) => b.email))]);

  return (
    <div>
      <h1 className="text-3xl">Bookings</h1>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Booking views" className="flex gap-1 rounded-lg bg-white p-1">
          {TABS.map((t) => (
            <Link
              key={t.scope}
              href={`/admin/bookings?scope=${t.scope}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              aria-current={t.scope === scope ? "page" : undefined}
              className={cn("inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm", t.scope === scope ? "bg-ink text-white" : "text-slate hover:text-ink")}
            >
              {t.label}
              {t.scope === "requests" && pending > 0 && (
                <span className={cn("tabular rounded-full px-2 py-0.5 text-xs font-medium", t.scope === scope ? "bg-white/20" : "bg-warning-tint text-warning")} data-testid="requests-count">
                  {pending}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <form role="search" className="flex gap-2">
          <input type="hidden" name="scope" value={scope} />
          <label htmlFor="q" className="sr-only">
            Search by name or email
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Search name or email" className="min-h-10 w-64 rounded-lg border border-line bg-white px-3 text-sm" />
          <button type="submit" className="rounded-lg bg-ink px-4 text-sm text-white">
            Search
          </button>
        </form>
      </div>
      <BookingsTable
        bookings={bookings}
        scope={scope}
        firmTimezone={settings.timezone}
        initialOpenId={typeof sp.id === "string" ? sp.id : undefined}
        clientIds={clientIds}
        team={team.map((m) => ({ id: m.id, label: memberLabel(m) }))}
        selfId={admin.userId}
      />
    </div>
  );
}
