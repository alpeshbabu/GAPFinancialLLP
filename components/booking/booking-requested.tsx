"use client";
import Link from "next/link";
import { Clock } from "lucide-react";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";
import { formatSlotWithFirm } from "@/lib/format";
import { CONFIRMED_KEY } from "./constants";

type Saved = { id: string; slotStart: string; slotEnd: string; timeZone: string; service: string };

const FIRM_TZ = "America/Los_Angeles";

const noopSubscribe = () => () => {};
function readSaved(): string | null {
  try {
    return sessionStorage.getItem(CONFIRMED_KEY);
  } catch {
    return null;
  }
}

/** /book/requested: the request is held for the firm to confirm (FR-7/FR-9). Copy comes from content/site.ts. */
export function BookingRequested({ copy, prepare }: { copy: { title: string; body: string; manageHint: string }; prepare: Record<string, string[]> }) {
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
          track("booking_requested", { service: saved.service });
          sessionStorage.setItem(flag, "1");
        }
      } catch {
        track("booking_requested", { service: saved.service });
      }
    }
  }, [b]);

  if (b === undefined) return <div className="h-64" aria-busy="true" />;

  const start = b ? new Date(b.slotStart) : null;
  const end = b ? new Date(b.slotEnd) : null;

  return (
    <div className="mx-auto max-w-2xl rounded-[16px] border border-line bg-white p-8 md:p-12">
      <Clock className="size-12 text-green" aria-hidden />
      <h1 className="mt-5 text-4xl">{copy.title}</h1>
      {b && start && end ? (
        <>
          <p className="mt-4 text-lg font-medium tabular" data-testid="requested-time">
            {formatSlotWithFirm(start, end, b.timeZone, FIRM_TZ)}
          </p>
          <p className="mt-2 text-slate" data-testid="requested-note">
            {copy.body}
          </p>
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
        <p className="mt-4 text-lg text-slate" data-testid="requested-note">
          {copy.body}
        </p>
      )}
      <p className="mt-10 border-t border-line pt-6 text-sm text-slate">
        {copy.manageHint}{" "}
        <Link href="/" className="text-green underline">
          Back to home
        </Link>
      </p>
    </div>
  );
}
