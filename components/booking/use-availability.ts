"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type ApiSlot = { start: string; end: string; state: "available" | "booked" };
type ApiResponse = { timezone: string; slotMinutes: number; generatedAt: string; earliest?: string; latest?: string; slots: ApiSlot[] };

/** YYYY-MM-DD of an instant in a time zone. */
export function dateKey(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function addDaysKey(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

const CHUNK = 31;

async function fetchRange(from: string, to: string, excludeBookingId?: string): Promise<ApiResponse> {
  const qs = new URLSearchParams({ from, to });
  if (excludeBookingId) qs.set("excludeBookingId", excludeBookingId);
  const res = await fetch(`/api/availability?${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`availability ${res.status}`);
  return res.json();
}

/**
 * Loads every slot from today through the booking horizon (31-day chunks per the API limit).
 * Re-fetches when the tab regains focus and every 60 s (FR-7 notes).
 */
export function useAvailability(opts: { excludeBookingId?: string; firmTimezone?: string } = {}) {
  const [slots, setSlots] = useState<ApiSlot[] | null>(null);
  const [firmTz, setFirmTz] = useState(opts.firmTimezone ?? "America/Los_Angeles");
  const [latest, setLatest] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState(0);
  const inflight = useRef(false);

  const load = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    try {
      // "Today" in the firm zone; 1 day earlier covers zones ahead of the firm.
      const today = addDaysKey(dateKey(new Date(), firmTz), -1);
      const first = await fetchRange(today, addDaysKey(today, CHUNK - 1), opts.excludeBookingId);
      let all = first.slots;
      if (first.latest) {
        const lastKey = dateKey(new Date(first.latest), first.timezone);
        const extra: Promise<ApiResponse>[] = [];
        for (let from = addDaysKey(today, CHUNK); from <= lastKey; from = addDaysKey(from, CHUNK)) {
          extra.push(fetchRange(from, addDaysKey(from, CHUNK - 1), opts.excludeBookingId));
        }
        for (const r of await Promise.all(extra)) all = all.concat(r.slots);
      }
      setFirmTz(first.timezone);
      setLatest(first.latest ?? null);
      setSlots(all);
      setError(false);
      setRefreshedAt(Date.now());
    } catch {
      setError(true);
    } finally {
      inflight.current = false;
    }
  }, [firmTz, opts.excludeBookingId]);

  useEffect(() => {
    // Subscribing to an external source (the availability API); state is set after the await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const onFocus = () => document.visibilityState === "visible" && void load();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    const id = window.setInterval(() => void load(), 60_000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      window.clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.excludeBookingId]);

  return { slots, firmTz, latest, error, reload: load, refreshedAt };
}
