"use client";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Loader2, Video } from "lucide-react";
import { useState } from "react";
import { booking as copy, bookingRequested, serviceLabel } from "@/content/site";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/field";
import { formatSlotWithFirm } from "@/lib/format";
import type { ServiceSlugEnum } from "@/lib/validation/common";
import { SlotPicker } from "./slot-picker";
import { useAvailability } from "./use-availability";

type Managed = {
  id: string;
  slotStart: string;
  slotEnd: string;
  status: "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  name: string;
  serviceInterest: ServiceSlugEnum;
  meetingUrl?: string;
  canModify: boolean;
  clientTimezone: string;
};

export function ManageBooking({
  token,
  initial,
  firmEmail,
  firmTimezone,
  cutoffHours,
  rebookHref,
}: {
  token: string;
  initial: Managed;
  firmEmail: string;
  firmTimezone: string;
  cutoffHours: number;
  rebookHref: string;
}) {
  const [b, setB] = useState(initial);
  const [mode, setMode] = useState<"view" | "reschedule">("view");
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const tz = b.clientTimezone;
  const when = formatSlotWithFirm(new Date(b.slotStart), new Date(b.slotEnd), tz, firmTimezone);
  const active = b.status === "PENDING" || b.status === "CONFIRMED";
  const pendingCopy = bookingRequested.body;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl">Your consultation</h1>
      <p aria-live="polite" className="sr-only">
        {notice?.text}
      </p>
      {notice && (
        <div role={notice.tone === "error" ? "alert" : "status"} className={`mt-6 rounded-lg p-4 text-[15px] ${notice.tone === "error" ? "bg-danger-tint text-danger" : "bg-green-tint text-green"}`} data-testid="manage-notice">
          {notice.text}
        </div>
      )}

      <div className="mt-6 rounded-[16px] border border-line bg-white p-6 md:p-8" data-testid="manage-card">
        <div className="flex flex-wrap items-center gap-2">
          {b.status === "PENDING" && <Badge tone="warning">Awaiting confirmation</Badge>}
          {b.status === "CONFIRMED" && <Badge tone="green">Confirmed</Badge>}
          {b.status === "DECLINED" && <Badge tone="gray">Declined</Badge>}
          {b.status === "CANCELLED" && <Badge tone="gray">Cancelled</Badge>}
          {(b.status === "COMPLETED" || b.status === "NO_SHOW") && <Badge tone="gray">Past</Badge>}
          <span className="text-sm text-slate">{serviceLabel(b.serviceInterest)}</span>
        </div>
        <p className={`mt-4 text-xl font-medium tabular ${b.status === "CANCELLED" ? "text-slate line-through" : ""}`} data-testid="manage-time">
          {when}
        </p>
        <p className="mt-1 text-slate">Booked for {b.name}</p>
        {b.status === "PENDING" && (
          <p className="mt-3 text-[15px] text-slate" data-testid="pending-note">
            {pendingCopy}
          </p>
        )}
        {b.meetingUrl && b.status === "CONFIRMED" && (
          <p className="mt-4 flex items-start gap-2 text-[15px]">
            <Video className="mt-0.5 size-5 text-green" aria-hidden />
            <a href={b.meetingUrl} className="break-all text-green underline">
              {b.meetingUrl}
            </a>
          </p>
        )}

        {(b.status === "CANCELLED" || b.status === "DECLINED") && (
          <Link href={rebookHref} className={buttonVariants({ className: "mt-6" })}>
            Book a new time
          </Link>
        )}

        {active && !b.canModify && (
          <div className="mt-6 flex gap-3 rounded-lg bg-warning-tint p-4 text-[15px] text-warning" data-testid="cutoff-message">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
            <p>
              Please email us to change this booking — online changes close {cutoffHours} hours before the start time.{" "}
              <a href={`mailto:${firmEmail}`} className="font-medium underline">
                {firmEmail}
              </a>
            </p>
          </div>
        )}

        {active && b.canModify && mode === "view" && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => setMode("reschedule")}>
              <CalendarClock className="size-4" aria-hidden /> Reschedule
            </Button>
            <CancelDialog
              token={token}
              onCancelled={(m) => {
                setB(m);
                setNotice({ tone: "ok", text: "Your consultation has been cancelled. We've emailed you a confirmation." });
              }}
              onError={(t) => setNotice({ tone: "error", text: t })}
            />
          </div>
        )}
      </div>

      {active && b.canModify && mode === "reschedule" && (
        <Reschedule
          token={token}
          booking={b}
          onDone={(m) => {
            setB(m);
            setMode("view");
            setNotice({ tone: "ok", text: "Done — your consultation has moved. We've emailed you an updated invite." });
          }}
          onCancel={() => setMode("view")}
        />
      )}
    </div>
  );
}

function CancelDialog({ token, onCancelled, onError }: { token: string; onCancelled: (m: Managed) => void; onError: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    const res = await fetch(`/api/bookings/manage/${token}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reason || undefined }),
    }).catch(() => null);
    setBusy(false);
    setOpen(false);
    if (res?.ok) onCancelled((await res.json()) as Managed);
    else onError(((await res?.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "We couldn't cancel. Please try again.");
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Cancel booking</Button>
      </DialogTrigger>
      <DialogContent title="Cancel this consultation?" description="The time will be released for others to book.">
        <label htmlFor="cancel-reason" className="block text-sm font-medium">
          Reason <span className="font-normal text-slate">(optional)</span>
        </label>
        <Textarea id="cancel-reason" className="mt-1.5" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="mt-5 flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost">Keep booking</Button>
          </DialogClose>
          <Button variant="danger" onClick={submit} disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Cancel consultation
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Reschedule({ token, booking, onDone, onCancel }: { token: string; booking: Managed; onDone: (m: Managed) => void; onCancel: () => void }) {
  const { slots, latest, error, reload } = useAvailability({ excludeBookingId: booking.id });
  const [tz, setTz] = useState(booking.clientTimezone);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const confirm = async () => {
    if (!selected) return;
    setBusy(true);
    setBanner(null);
    const res = await fetch(`/api/bookings/manage/${token}/reschedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotStart: selected, clientTimezone: tz }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) return onDone((await res.json()) as Managed);
    const body = (await res?.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    if (body?.error?.code === "SLOT_TAKEN" || body?.error?.code === "SLOT_UNAVAILABLE") {
      setSelected(null);
      setBanner(copy.slotTakenMessage);
      void reload();
    } else setBanner(body?.error?.message ?? "Something went wrong. Please try again.");
  };

  return (
    <section aria-labelledby="resched-h" className="mt-8 rounded-[16px] border border-line bg-white p-6 md:p-8">
      <h2 id="resched-h" className="text-2xl">
        Choose a new time
      </h2>
      {banner && (
        <div role="alert" className="mt-4 rounded-lg bg-danger-tint p-4 text-[15px] text-danger" data-testid="booking-banner">
          {banner}
        </div>
      )}
      <div className="mt-6">
        <SlotPicker slots={slots} error={error} onRetry={reload} latest={latest} timeZone={tz} onTimeZoneChange={setTz} selected={selected} onSelect={setSelected} currentStart={booking.slotStart} />
      </div>
      <div className="mt-8 flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={onCancel}>
          Never mind
        </Button>
        <Button disabled={!selected || busy} onClick={confirm}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Confirm new time
        </Button>
      </div>
    </section>
  );
}
