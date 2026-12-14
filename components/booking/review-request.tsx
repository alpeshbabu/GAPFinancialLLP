"use client";
import Link from "next/link";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useState } from "react";
import { serviceLabel } from "@/content/site";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { formatSlotWithFirm } from "@/lib/format";
import type { ServiceSlugEnum } from "@/lib/validation/common";

export type ReviewBooking = {
  id: string;
  status: string;
  /** Name of the team member who already took it, if confirmed. */
  assignedTo?: string | null;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  serviceInterest: ServiceSlugEnum;
  message?: string | null;
  slotStart: string;
  slotEnd: string;
  clientTimezone: string;
  revenueBand?: string | null;
  entityType?: string | null;
  createdAt: string;
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Awaiting your confirmation",
  CONFIRMED: "Confirmed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  NO_SHOW: "No-show",
};

export function ReviewRequest({
  booking,
  token,
  reviewer,
  initialAction,
  firmTimezone,
}: {
  booking: ReviewBooking;
  token: string;
  /** The team member this link belongs to; confirming assigns the consultation to them. */
  reviewer: { id: string; name: string };
  initialAction: "confirm" | "decline";
  firmTimezone: string;
}) {
  const [status, setStatus] = useState(booking.status);
  const [assignedTo, setAssignedTo] = useState<string | null>(booking.assignedTo ?? null);
  const [mode, setMode] = useState<"view" | "decline">(initialAction === "decline" ? "decline" : "view");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decided, setDecided] = useState(false);

  const decide = async (action: "confirm" | "decline") => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/bookings/${booking.id}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, userId: reviewer.id, action, reason: reason || undefined }),
    }).catch(() => null);
    setBusy(false);
    const body = (await res?.json().catch(() => null)) as { status?: string; assignedTo?: { name: string }; error?: { message?: string } } | null;
    if (res?.ok && body?.status) {
      setStatus(body.status);
      setAssignedTo(body.assignedTo?.name ?? null);
      setDecided(true);
      return;
    }
    setError(body?.error?.message ?? "Something went wrong. Please try again.");
  };

  const when = formatSlotWithFirm(new Date(booking.slotStart), new Date(booking.slotEnd), firmTimezone, firmTimezone);
  const rows: [string, string | null | undefined][] = [
    ["When", when],
    ["Client time zone", booking.clientTimezone],
    ["Email", booking.email],
    ["Phone", booking.phone],
    ["Company", booking.company],
    ["Service interest", serviceLabel(booking.serviceInterest)],
    ["Revenue band", booking.revenueBand],
    ["Entity type", booking.entityType],
    ["Message", booking.message],
    ["Requested", new Date(booking.createdAt).toLocaleString("en-US", { timeZone: firmTimezone })],
  ];

  return (
    <div className="mx-auto max-w-2xl rounded-[16px] border border-line bg-white p-8 md:p-12" data-testid="review-request">
      <p className="text-sm uppercase tracking-[0.18em] text-slate">Consultation request</p>
      <h1 className="mt-2 text-4xl">{booking.name}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Badge tone={status === "PENDING" ? "warning" : status === "CONFIRMED" ? "green" : "gray"}>{STATUS_LABEL[status] ?? status}</Badge>
        {status === "CONFIRMED" && assignedTo && <span className="text-sm text-slate">with {assignedTo}</span>}
      </div>
      <p className="mt-4 text-sm text-slate" data-testid="reviewer">
        Reviewing as <strong className="text-ink">{reviewer.name}</strong>. If you confirm, this consultation is yours and the calendar invitation comes to you.
      </p>

      <dl className="mt-8 space-y-3 text-sm">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs uppercase tracking-wide text-slate">{k}</dt>
              <dd className="mt-0.5 whitespace-pre-wrap text-ink">{v}</dd>
            </div>
          ))}
      </dl>

      <p aria-live="polite" className="sr-only">
        {decided ? STATUS_LABEL[status] : ""}
      </p>
      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-danger-tint p-4 text-sm text-danger">
          {error}
        </p>
      )}

      {status === "PENDING" && mode === "view" && (
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => decide("confirm")} disabled={busy} aria-busy={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}
            Confirm and take it
          </Button>
          <Button size="lg" variant="outline" onClick={() => setMode("decline")} disabled={busy}>
            <XCircle className="size-4" aria-hidden /> Decline…
          </Button>
        </div>
      )}

      {status === "PENDING" && mode === "decline" && (
        <div className="mt-8 rounded-lg bg-sand p-5">
          <label htmlFor="decline-reason" className="block text-sm font-medium">
            Reason <span className="font-normal text-slate">(optional, internal — not shown to the client)</span>
          </label>
          <Textarea id="decline-reason" className="mt-1.5" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          <p className="mt-3 text-sm text-slate">The client will be emailed a link to pick another time, and this slot reopens.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="danger" onClick={() => decide("decline")} disabled={busy} aria-busy={busy}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Decline request
            </Button>
            <Button variant="ghost" onClick={() => setMode("view")} disabled={busy}>
              Back
            </Button>
          </div>
        </div>
      )}

      {decided && status === "CONFIRMED" && (
        <p role="status" className="mt-8 rounded-lg bg-green-tint p-4 text-[15px] text-green" data-testid="review-result">
          Confirmed. The client has been emailed, the calendar invitation is on its way to your inbox, and the rest of the team has been told.
        </p>
      )}
      {decided && status === "DECLINED" && (
        <p role="status" className="mt-8 rounded-lg bg-sand p-4 text-[15px] text-ink" data-testid="review-result">
          Declined. The client has been asked to pick another time, and the slot is open again.
        </p>
      )}
      {!decided && status !== "PENDING" && (
        <p className="mt-8 text-[15px] text-slate" data-testid="review-result">
          This request is no longer pending ({(STATUS_LABEL[status] ?? status).toLowerCase()}
          {status === "CONFIRMED" && assignedTo ? ` by ${assignedTo}` : ""}).
        </p>
      )}

      <p className="mt-10 border-t border-line pt-6 text-sm text-slate">
        <Link href={`/admin/bookings?id=${booking.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
          Open in admin
        </Link>
      </p>
    </div>
  );
}
