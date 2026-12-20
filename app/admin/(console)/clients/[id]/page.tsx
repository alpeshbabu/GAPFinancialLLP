import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ExternalLink, Inbox, Mail, MessageSquareText, Phone, PhoneCall, StickyNote, Users } from "lucide-react";
import { ActivityComposer } from "@/components/admin/activity-composer";
import { ClientForm } from "@/components/admin/client-form";
import { ClientStatusBadge } from "@/components/admin/client-status-badge";
import { DeleteClientButton } from "@/components/admin/delete-client-button";
import { Panel } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { serviceLabel } from "@/content/site";
import { currentAdmin } from "@/lib/admin-session";
import { getSettings } from "@/lib/booking/service";
import { getClientDetail, teamMembers } from "@/lib/clients";
import { formatDateShort, formatTime, timeZoneAbbr } from "@/lib/format";
import { canAccessClient, isOwner } from "@/lib/permissions";
import { ENTITY_TYPE_LABELS } from "@/lib/validation/common";
import { ACTIVITY_TYPE_LABELS } from "@/lib/validation/portal";

const ACTIVITY_ICON = { NOTE: StickyNote, CALL: PhoneCall, EMAIL: Mail, MEETING: Users } as const;
const BOOKING_LABEL = { PENDING: "Awaiting confirmation", CONFIRMED: "Confirmed", DECLINED: "Declined", CANCELLED: "Cancelled", COMPLETED: "Completed", NO_SHOW: "No-show" } as const;

type TimelineItem = { key: string; at: Date; Icon: typeof Mail; title: React.ReactNode; body?: string; meta?: string };

export default async function ClientDetailPage({ params }: PageProps<"/admin/clients/[id]">) {
  const admin = await currentAdmin();
  const detail = await getClientDetail((await params).id);
  if (!detail || !canAccessClient(admin, detail.client)) notFound();
  const { client, bookings, inquiries } = detail;
  const [settings, team] = await Promise.all([getSettings(), teamMembers()]);
  const tz = settings.timezone;
  const when = (d: Date) => `${formatDateShort(d, tz)}, ${formatTime(d, tz)} ${timeZoneAbbr(tz, d)}`;

  const timeline: TimelineItem[] = [
    ...client.activities.map((a) => ({
      key: a.id,
      at: a.occurredAt,
      Icon: ACTIVITY_ICON[a.type],
      title: <Badge tone="neutral">{ACTIVITY_TYPE_LABELS[a.type]}</Badge>,
      body: a.body,
      meta: a.author?.name ? `Logged by ${a.author.name}` : undefined,
    })),
    ...bookings.map((b) => ({
      key: b.id,
      at: b.createdAt,
      Icon: CalendarDays,
      title: (
        <span>
          {b.status === "PENDING" ? "Requested" : "Booked"} a consultation for{" "}
          <Link href={`/admin/bookings?id=${b.id}&scope=${b.status === "CANCELLED" || b.status === "DECLINED" ? "cancelled" : b.status === "PENDING" ? "requests" : b.slotStart > new Date() ? "upcoming" : "past"}`} className="font-medium text-green">
            {when(b.slotStart)}
          </Link>{" "}
          · {BOOKING_LABEL[b.status]}
        </span>
      ),
      body: b.message ?? undefined,
      meta: serviceLabel(b.serviceInterest),
    })),
    ...inquiries.map((i) => ({
      key: i.id,
      at: i.createdAt,
      Icon: Inbox,
      title: <span>Sent a website inquiry</span>,
      body: i.message,
      meta: serviceLabel(i.serviceInterest),
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate">
        <Link href="/admin/clients" className="hover:text-green">
          Clients
        </Link>{" "}
        / <span className="text-ink">{client.name}</span>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl">{client.name}</h1>
            <ClientStatusBadge status={client.status} />
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate">
            {client.company && <span>{client.company}</span>}
            {client.entityType && <span>{ENTITY_TYPE_LABELS[client.entityType]}</span>}
            <a href={`mailto:${client.email}`} className="inline-flex items-center gap-1 text-green hover:underline">
              <Mail className="size-3.5" aria-hidden />
              {client.email}
            </a>
            {client.phone && (
              <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 text-green hover:underline">
                <Phone className="size-3.5" aria-hidden />
                {client.phone}
              </a>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {client.portalUrl ? (
            <a href={client.portalUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({})}>
              Open in client portal
              <ExternalLink className="size-4" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : (
            <span className="rounded-lg border border-dashed border-line px-3 py-2 text-sm text-slate">No portal link yet. Add it under Details.</span>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <Panel title="Log activity">
            <ActivityComposer clientId={client.id} />
          </Panel>
          <Panel title="Timeline">
            {timeline.length === 0 ? (
              <p className="text-sm text-slate">No history yet.</p>
            ) : (
              <ol className="space-y-5" data-testid="client-timeline">
                {timeline.map(({ key, at, Icon, title, body, meta }) => (
                  <li key={key} className="flex gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-sand text-slate">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="text-ink">{title}</div>
                        <time dateTime={at.toISOString()} className="text-xs text-slate">
                          {when(at)}
                        </time>
                      </div>
                      {body && <p className="mt-1.5 whitespace-pre-wrap rounded-lg bg-sand/60 p-3 text-sm text-ink">{body}</p>}
                      {meta && <p className="mt-1 text-xs text-slate">{meta}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Details">
            <ClientForm
              clientId={client.id}
              owner={isOwner(admin)}
              team={team.map(({ id, name }) => ({ id, name }))}
              initial={{
                name: client.name,
                email: client.email,
                phone: client.phone ?? "",
                company: client.company ?? "",
                entityType: client.entityType ?? "",
                services: client.services,
                status: client.status,
                portalUrl: client.portalUrl ?? "",
                assignedToId: client.assignedToId ?? "",
              }}
            />
          </Panel>
          <Panel title="At a glance">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-slate">Consultations</dt>
                <dd className="mt-1 font-display text-2xl">{bookings.length}</dd>
              </div>
              <div>
                <dt className="text-slate">Inquiries</dt>
                <dd className="mt-1 font-display text-2xl">{inquiries.length}</dd>
              </div>
              <div>
                <dt className="text-slate">Logged activity</dt>
                <dd className="mt-1 font-display text-2xl">{client.activities.length}</dd>
              </div>
              <div>
                <dt className="text-slate">Client since</dt>
                <dd className="mt-1 text-ink">{formatDateShort(client.createdAt, tz)}</dd>
              </div>
            </dl>
            <p className="mt-4 flex items-start gap-2 text-xs text-slate">
              <MessageSquareText className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              Client messages and documents are in the client portal, not here.
            </p>
          </Panel>
          {isOwner(admin) && (
            <div className="text-right">
              <DeleteClientButton clientId={client.id} name={client.name} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
