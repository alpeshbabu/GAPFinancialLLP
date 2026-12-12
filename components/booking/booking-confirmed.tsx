"use client";
import Link from "next/link";
import { CalendarPlus, CheckCircle2, Video } from "lucide-react";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { buttonVariants } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { formatSlotWithFirm } from "@/lib/format";
import { googleCalendarUrl } from "@/lib/ics-link";
import { CONFIRMED_KEY } from "./constants";

type Saved = { id: string; slotStart: string; slotEnd: string; meetingUrl?: string; icsUrl: string; timeZone: string; service: string };

const FIRM_TZ = "America/Los_Angeles";

const noopSubscribe = () => () => {};
function readSaved(): string | null {
  try {
    return sessionStorage.getItem(CONFIRMED_KEY);
  } catch {
    return null;
  }
}

export function BookingConfirmed({ prepare }: { prepare: Record<string, string[]> }) {
  // undefined on the server, string|null in the browser.
  const raw = useSyncExternalStore(noopSubscribe, readSaved, () => undefined);
  const b = useMemo<Saved | null | undefined>(() => {
    if (raw === undefined) return undefined;
    try {
      return raw ? (JSON.parse(raw) as Saved) : null;
    } catch {
      return null;
    }
  }, [raw]);

  useEffect(() => {
    const saved = b;
    if (saved) {
      // No PII: service only (US-11.2). Fire once per booking.
      const flag = `gap:tracked:${saved.id}`;
      try {
        if (!sessionStorage.getItem(flag)) {
          track("booking_confirmed", { service: saved.service });
          sessionStorage.setItem(flag, "1");
        }
      } catch {
        track("booking_confirmed", { service: saved.service });
      }
    }
  }, [b]);

  if (b === undefined) return <div className="h-64" aria-busy="true" />;

  const start = b ? new Date(b.slotStart) : null;
  const end = b ? new Date(b.slotEnd) : null;

  return (
    <div className="mx-auto max-w-2xl rounded-[16px] border border-line bg-white p-8 md:p-12">
      <CheckCircle2 className="size-12 text-green" aria-hidden />
      <h1 className="mt-5 text-4xl">You&apos;re booked</h1>
      {b && start && end ? (
        <>
          <p className="mt-4 text-lg font-medium tabular" data-testid="confirmed-time">
            {formatSlotWithFirm(start, end, b.timeZone, FIRM_TZ)}
          </p>
          <p className="mt-2 text-slate">A confirmation email with a calendar invite is on its way.</p>
          {b.meetingUrl && (
            <p className="mt-6 flex items-start gap-2 text-[15px]">
              <Video className="mt-0.5 size-5 text-green" aria-hidden />
              <span>
                Video call:{" "}
                <a href={b.meetingUrl} className="break-all font-medium text-green underline" data-testid="meeting-link">
                  {b.meetingUrl}
                </a>
              </span>
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={b.icsUrl} className={buttonVariants()} data-testid="ics-link">
              <CalendarPlus className="size-4" aria-hidden /> Add to calendar (.ics)
            </a>
            <a
              href={googleCalendarUrl({ start, end, title: "GAP Financial — free consultation", description: "Free consultation with GAP Financial.", meetingUrl: b.meetingUrl })}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              Google Calendar<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
          {prepare[b.service] && (
            <div className="mt-10">
              <h2 className="text-2xl">What to prepare</h2>
              <ul className="mt-3 space-y-2 text-[15px] text-ink">
                {prepare[b.service].map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        <p className="mt-4 text-lg text-slate">Your consultation is confirmed. Check your email for the details and calendar invite.</p>
      )}
      <p className="mt-10 border-t border-line pt-6 text-sm text-slate">
        Need to change it? Use the link in your confirmation email. <Link href="/" className="text-green underline">Back to home</Link>
      </p>
    </div>
  );
}
