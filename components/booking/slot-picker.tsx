"use client";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { booking as copy } from "@/content/site";
import { Button } from "@/components/ui/button";
import { MonthCalendar, monthOf } from "./month-calendar";
import { SlotList } from "./slot-list";
import { TimezoneSelect } from "./timezone-select";
import { dateKey, type ApiSlot } from "./use-availability";

function dayHeading(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

/**
 * Calendar + day panel + time-zone line. Shared by /book and the reschedule flow.
 * Days and times are grouped/rendered in the viewer's selected time zone.
 */
export function SlotPicker({
  slots,
  error,
  onRetry,
  latest,
  timeZone,
  onTimeZoneChange,
  selected,
  onSelect,
  currentStart,
}: {
  slots: ApiSlot[] | null;
  error: boolean;
  onRetry: () => void;
  latest: string | null;
  timeZone: string;
  onTimeZoneChange: (tz: string) => void;
  selected: string | null;
  onSelect: (start: string | null) => void;
  currentStart?: string;
}) {
  const today = dateKey(new Date(), timeZone);
  const byDay = useMemo(() => {
    const map = new Map<string, ApiSlot[]>();
    for (const s of slots ?? []) {
      const k = dateKey(new Date(s.start), timeZone);
      map.set(k, [...(map.get(k) ?? []), s]);
    }
    return map;
  }, [slots, timeZone]);
  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const [k, list] of byDay) c.set(k, list.filter((s) => s.state === "available" && s.start !== currentStart).length);
    return c;
  }, [byDay, currentStart]);

  const firstAvailableDay = useMemo(() => [...counts.entries()].filter(([, n]) => n > 0).map(([k]) => k).sort()[0], [counts]);
  // Derived view state: an explicit choice wins; otherwise follow the selected slot
  // (re-keyed to the current time zone), then the first day with openings.
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [pickedMonth, setPickedMonth] = useState<string | null>(null);
  const [pickedFocus, setPickedFocus] = useState<string | null>(null);
  const selectedDay = selected ? dateKey(new Date(selected), timeZone) : null;
  const day = selectedDay ?? pickedDay ?? firstAvailableDay ?? null;
  const month = pickedMonth ?? monthOf(day ?? today);
  const focused = pickedFocus ?? day ?? today;
  const setDay = setPickedDay;
  const setMonth = setPickedMonth;
  const setFocused = setPickedFocus;

  const minMonth = monthOf(today);
  const maxMonth = latest ? monthOf(dateKey(new Date(latest), timeZone)) : minMonth;
  const daySlots = day ? (byDay.get(day) ?? []) : [];
  const noneInHorizon = slots !== null && firstAvailableDay === undefined;

  if (error && slots === null) {
    return (
      <div role="alert" className="rounded-[12px] border border-line p-8 text-center">
        <p className="text-ink">We couldn&apos;t load available times.</p>
        <Button variant="outline" className="mt-4" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden /> Try again
        </Button>
      </div>
    );
  }

  if (slots === null) {
    return (
      <div aria-busy="true" aria-label="Loading available times" className="grid gap-8 md:grid-cols-[1fr_minmax(0,16rem)]">
        <div className="grid animate-pulse grid-cols-7 gap-1.5">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-lg bg-sand" />
          ))}
        </div>
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-sand" />
          ))}
        </div>
      </div>
    );
  }

  if (noneInHorizon) {
    return (
      <div className="rounded-[12px] border border-line p-8 text-center">
        <p className="text-lg text-ink">{copy.emptyHorizon}</p>
        <Link href="/contact" className="mt-3 inline-block font-medium text-green">
          Contact us →
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
      <MonthCalendar
        month={month}
        onMonthChange={setMonth}
        minMonth={minMonth}
        maxMonth={maxMonth}
        today={today}
        selected={day}
        focused={focused}
        onFocusChange={setFocused}
        onSelect={(k) => {
          setDay(k);
          if (selected && dateKey(new Date(selected), timeZone) !== k) onSelect(null);
        }}
        counts={counts}
      />
      <div>
        <h3 id="day-heading" className="font-display text-lg" data-testid="day-heading">
          {day ? dayHeading(day) : "Choose a date"}
        </h3>
        <div className="mt-3">
          {day && daySlots.length > 0 ? (
            <SlotList
              slots={daySlots}
              timeZone={timeZone}
              selected={selected}
              onSelect={(start) => {
                // Remember the day so it stays in view if the selection is later cleared (e.g. 409).
                setDay(day);
                onSelect(start);
              }}
              currentStart={currentStart}
              labelledBy="day-heading"
            />
          ) : (
            <p className="rounded-lg bg-sand p-4 text-[15px] text-slate" data-testid="empty-day">
              {copy.emptyDay}
            </p>
          )}
        </div>
        <div className="mt-5">
          <TimezoneSelect value={timeZone} onChange={onTimeZoneChange} />
        </div>
      </div>
    </div>
  );
}
