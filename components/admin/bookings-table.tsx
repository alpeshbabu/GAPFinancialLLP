"use client";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, MoreHorizontal } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { serviceLabel } from "@/content/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, SheetContent } from "@/components/ui/dialog";
import { NativeSelect, Textarea } from "@/components/ui/field";
import { ClientLinkButton } from "./client-link-button";
import { formatDateShort, formatTime, timeZoneAbbr } from "@/lib/format";
import { ENTITY_TYPE_LABELS, REVENUE_BAND_LABELS, type ServiceSlugEnum } from "@/lib/validation/common";

export type AdminBookingStatus = "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";

export type AdminBookingRow = {
  id: string;
  slotStart: string;
  slotEnd: string;
  status: AdminBookingStatus;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  serviceInterest: ServiceSlugEnum;
  revenueBand?: keyof typeof REVENUE_BAND_LABELS;
  entityType?: keyof typeof ENTITY_TYPE_LABELS;
  message?: string;
  clientTimezone: string;
  emailStatus: "PENDING" | "SENT" | "FAILED";
  cancelReason?: string;
  cancelledBy?: string;
  declineReason?: string;
  confirmedAt?: string;
  /** The team member who took the consultation (set on confirm). */
  assignedTo?: { id: string; name: string; label: string };
  createdAt: string;
};

export type TeamOption = { id: string; label: string };

type Action = "confirm" | "decline" | "cancel" | "complete" | "no_show";
type ReasonDialog = { kind: "cancel" | "decline"; booking: AdminBookingRow } | null;

const STATUS_TONE = { PENDING: "warning", CONFIRMED: "green", DECLINED: "gray", CANCELLED: "gray", COMPLETED: "neutral", NO_SHOW: "warning" } as const;
const STATUS_LABEL = { PENDING: "Awaiting confirmation", CONFIRMED: "Confirmed", DECLINED: "Declined", CANCELLED: "Cancelled", COMPLETED: "Completed", NO_SHOW: "No-show" } as const;

export function BookingsTable({
  bookings,
  scope,
  firmTimezone,
  initialOpenId,
  clientIds = {},
  team = [],
  selfId,
}: {
  bookings: AdminBookingRow[];
  scope: string;
  firmTimezone: string;
  initialOpenId?: string;
  clientIds?: Record<string, string>;
  /** Active team members a request can be assigned to. */
  team?: TeamOption[];
  selfId?: string;
}) {
  const router = useRouter();
  const [detail, setDetail] = useState<AdminBookingRow | null>(() => bookings.find((b) => b.id === initialOpenId) ?? null);
  const [reasonDialog, setReasonDialog] = useState<ReasonDialog>(null);
  const [reason, setReason] = useState("");
  const [assignDialog, setAssignDialog] = useState<AdminBookingRow | null>(null);
  const [assignee, setAssignee] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const act = async (b: AdminBookingRow, action: Action, why?: string, assignedToId?: string) => {
    setBusy(b.id);
    const res = await fetch(`/api/admin/bookings/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason: why || undefined, assignedToId }),
    });
    setBusy(null);
    const body = await res.json().catch(() => null);
    const who = action === "confirm" && body?.assignedTo?.name ? ` and assigned to ${body.assignedTo.name}` : "";
    const done = { confirm: `confirmed${who}`, decline: "declined", cancel: "cancelled", complete: "marked completed", no_show: "marked no-show" }[action];
    setMessage(res.ok ? `Booking for ${b.name} ${done}.` : (body?.error?.message ?? "Update failed."));
    setDetail(null);
    router.refresh();
  };

  const openReason = (kind: "cancel" | "decline", b: AdminBookingRow) => {
    setReason("");
    setReasonDialog({ kind, booking: b });
    setDetail(null);
  };

  /** Confirming assigns the consultation: pick who takes it (defaults to the signed-in member). */
  const openConfirm = (b: AdminBookingRow) => {
    setAssignee(team.some((m) => m.id === selfId) ? selfId! : (team[0]?.id ?? ""));
    setAssignDialog(b);
    setDetail(null);
  };

  const when = (b: AdminBookingRow) => `${formatDateShort(new Date(b.slotStart), firmTimezone)} · ${formatTime(new Date(b.slotStart), firmTimezone)} ${timeZoneAbbr(firmTimezone, new Date(b.slotStart))}`;
  const isPast = (b: AdminBookingRow) => new Date(b.slotStart).getTime() < now;
  const isActive = (b: AdminBookingRow) => b.status === "PENDING" || b.status === "CONFIRMED";

  return (
    <>
      <p role="status" className="sr-only">
        {message}
      </p>
      {message && <p className="mt-4 rounded-lg bg-white p-3 text-sm text-ink">{message}</p>}
      <div className="mt-6 overflow-x-auto rounded-[12px] border border-line bg-white">
        <table className="w-full min-w-[760px] text-left text-sm" data-testid="bookings-table">
          <caption className="sr-only">{scope} bookings, times in Pacific</caption>
          <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wide text-slate">
            <tr>
              <th scope="col" className="px-4 py-3">
                Date / time (PT)
              </th>
              <th scope="col" className="px-4 py-3">
                Client
              </th>
              <th scope="col" className="px-4 py-3">
                Email
              </th>
              <th scope="col" className="px-4 py-3">
                Service
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {bookings.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate">
                  {scope === "requests" ? "No requests waiting for confirmation." : "No bookings here."}
                </td>
              </tr>
            )}
            {bookings.map((b) => (
              <tr key={b.id} className="cursor-pointer hover:bg-sand/40" onClick={() => setDetail(b)} data-booking-id={b.id}>
                <td className="tabular whitespace-nowrap px-4 py-3 font-medium">{when(b)}</td>
                <td className="px-4 py-3">{b.name}</td>
                <td className="px-4 py-3">{b.email}</td>
                <td className="px-4 py-3">{serviceLabel(b.serviceInterest)}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-2">
                    <Badge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
                    {b.assignedTo && (
                      <span className="text-xs text-slate" data-testid="assigned-to">
                        with {b.assignedTo.name}
                      </span>
                    )}
                    {b.emailStatus === "FAILED" && (
                      <span title="The last email to the client failed to send" data-testid="email-failed">
                        <AlertTriangle className="size-4 text-warning" aria-hidden />
                        <span className="sr-only">Client email failed</span>
                      </span>
                    )}
                  </span>
                </td>
                <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger className="inline-flex size-9 items-center justify-center rounded-md hover:bg-sand" aria-label={`Actions for ${b.name}`}>
                      {busy === b.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <MoreHorizontal className="size-4" aria-hidden />}
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Content align="end" className="z-50 min-w-44 rounded-lg border border-line bg-white p-1 text-sm shadow-lg">
                        <MenuItem onSelect={() => setDetail(b)}>View</MenuItem>
                        {b.status === "PENDING" && (
                          <>
                            <MenuItem onSelect={() => openConfirm(b)}>Confirm…</MenuItem>
                            <MenuItem onSelect={() => openReason("decline", b)}>Decline…</MenuItem>
                          </>
                        )}
                        {isActive(b) && !isPast(b) && <MenuItem onSelect={() => openReason("cancel", b)}>Cancel…</MenuItem>}
                        {b.status === "CONFIRMED" && isPast(b) && (
                          <>
                            <MenuItem onSelect={() => act(b, "complete")}>Mark completed</MenuItem>
                            <MenuItem onSelect={() => act(b, "no_show")}>Mark no-show</MenuItem>
                          </>
                        )}
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        {detail && (
          <SheetContent title={detail.name}>
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <ClientLinkButton clientId={clientIds[detail.email]} source={{ fromBookingId: detail.id }} />
            </div>
            <dl className="space-y-3 text-sm">
              {(
                [
                  ["When (PT)", when(detail)],
                  ["Client time zone", detail.clientTimezone],
                  ["Status", STATUS_LABEL[detail.status]],
                  ["Assigned to", detail.assignedTo?.label],
                  ["Email", detail.email],
                  ["Phone", detail.phone],
                  ["Company", detail.company],
                  ["Service", serviceLabel(detail.serviceInterest)],
                  ["Revenue band", detail.revenueBand && REVENUE_BAND_LABELS[detail.revenueBand]],
                  ["Entity type", detail.entityType && ENTITY_TYPE_LABELS[detail.entityType]],
                  ["Message", detail.message],
                  ["Client email", detail.emailStatus],
                  ["Confirmed", detail.confirmedAt && new Date(detail.confirmedAt).toLocaleString("en-US", { timeZone: firmTimezone })],
                  ["Decline reason", detail.declineReason],
                  ["Cancelled by", detail.cancelledBy],
                  ["Cancel reason", detail.cancelReason],
                  ["Requested", new Date(detail.createdAt).toLocaleString("en-US", { timeZone: firmTimezone })],
                ] as [string, string | undefined][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs uppercase tracking-wide text-slate">{k}</dt>
                    <dd className="mt-0.5 whitespace-pre-wrap text-ink">{v}</dd>
                  </div>
                ))}
            </dl>
            <div className="mt-6 flex flex-wrap gap-2">
              {detail.status === "PENDING" && (
                <>
                  <Button onClick={() => openConfirm(detail)} disabled={busy === detail.id}>
                    Confirm…
                  </Button>
                  <Button variant="outline" onClick={() => openReason("decline", detail)}>
                    Decline…
                  </Button>
                </>
              )}
              {isActive(detail) && !isPast(detail) && (
                <Button variant="danger" onClick={() => openReason("cancel", detail)}>
                  Cancel booking…
                </Button>
              )}
            </div>
          </SheetContent>
        )}
      </Dialog>

      <Dialog open={!!assignDialog} onOpenChange={(o) => !o && setAssignDialog(null)}>
        {assignDialog && (
          <DialogContent
            title={`Confirm ${assignDialog.name}'s request`}
            description="The client gets their confirmation and video link, and the calendar invitation goes to whoever takes the consultation."
          >
            <label htmlFor="assign-to" className="block text-sm font-medium">
              Who takes this consultation?
            </label>
            <NativeSelect id="assign-to" className="mt-1.5" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                  {m.id === selfId ? " (you)" : ""}
                </option>
              ))}
            </NativeSelect>
            <div className="mt-5 flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="ghost">Back</Button>
              </DialogClose>
              <Button
                disabled={busy === assignDialog.id || !assignee}
                onClick={async () => {
                  const booking = assignDialog;
                  setAssignDialog(null);
                  await act(booking, "confirm", undefined, assignee);
                }}
              >
                Confirm request
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!reasonDialog} onOpenChange={(o) => !o && setReasonDialog(null)}>
        {reasonDialog && (
          <DialogContent
            title={reasonDialog.kind === "decline" ? `Decline ${reasonDialog.booking.name}'s request?` : `Cancel ${reasonDialog.booking.name}'s consultation?`}
            description={
              reasonDialog.kind === "decline"
                ? "The client will get an email asking them to pick another time, and the slot reopens."
                : "The client will get a cancellation email with a link to rebook, and the slot reopens."
            }
          >
            <label htmlFor="admin-reason" className="block text-sm font-medium">
              Reason <span className="font-normal text-slate">(optional, internal)</span>
            </label>
            <Textarea id="admin-reason" className="mt-1.5" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="mt-5 flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="ghost">Keep</Button>
              </DialogClose>
              <Button
                variant="danger"
                disabled={busy === reasonDialog.booking.id}
                onClick={async () => {
                  const { kind, booking } = reasonDialog;
                  setReasonDialog(null);
                  await act(booking, kind, reason);
                }}
              >
                {reasonDialog.kind === "decline" ? "Decline request" : "Cancel booking"}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

function MenuItem({ children, onSelect }: { children: React.ReactNode; onSelect: () => void }) {
  return (
    <DropdownMenu.Item onSelect={onSelect} className="cursor-pointer rounded-md px-3 py-2 outline-none data-[highlighted]:bg-sand">
      {children}
    </DropdownMenu.Item>
  );
}
