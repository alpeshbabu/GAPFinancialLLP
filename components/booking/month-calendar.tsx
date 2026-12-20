"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

/** Pure date-key helpers (YYYY-MM-DD, no time zone). */
export function shiftKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
export function monthOf(key: string): string {
  return key.slice(0, 7);
}
function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return t.toISOString().slice(0, 7);
}
function weekday(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
function label(key: string, opts: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * Month grid (role="grid") with roving focus: arrows ±1 day / ±1 week, Home/End = week start/end,
 * PageUp/PageDown = month (04 §6). Each day announces its open-slot count.
 */
export function MonthCalendar({
  month,
  onMonthChange,
  minMonth,
  maxMonth,
  today,
  selected,
  focused,
  onFocusChange,
  onSelect,
  counts,
}: {
  month: string;
  onMonthChange: (m: string) => void;
  minMonth: string;
  maxMonth: string;
  today: string;
  selected: string | null;
  focused: string;
  onFocusChange: (key: string) => void;
  onSelect: (key: string) => void;
  counts: Map<string, number>;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);

  const weeks = useMemo(() => {
    const first = `${month}-01`;
    const lead = weekday(first);
    const n = daysInMonth(month);
    const cells: (string | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= n; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
    while (cells.length % 7) cells.push(null);
    const rows: (string | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [month]);

  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
  }, [focused, month]);

  const move = (key: string) => {
    const m = monthOf(key);
    if (m < minMonth || m > maxMonth) return;
    shouldFocus.current = true;
    if (m !== month) onMonthChange(m);
    onFocusChange(key);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, key: string) => {
    const wd = weekday(key);
    const map: Record<string, () => string> = {
      ArrowLeft: () => shiftKey(key, -1),
      ArrowRight: () => shiftKey(key, 1),
      ArrowUp: () => shiftKey(key, -7),
      ArrowDown: () => shiftKey(key, 7),
      Home: () => shiftKey(key, -wd),
      End: () => shiftKey(key, 6 - wd),
      PageUp: () => {
        const m = shiftMonth(monthOf(key), -1);
        return `${m}-${String(Math.min(Number(key.slice(8)), daysInMonth(m))).padStart(2, "0")}`;
      },
      PageDown: () => {
        const m = shiftMonth(monthOf(key), 1);
        return `${m}-${String(Math.min(Number(key.slice(8)), daysInMonth(m))).padStart(2, "0")}`;
      },
    };
    const fn = map[e.key];
    if (fn) {
      e.preventDefault();
      move(fn());
    }
  };

  const focusKey = monthOf(focused) === month ? focused : `${month}-01`;
  const monthLabel = label(`${month}-01`, { month: "long", year: "numeric" });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 id="cal-month" className="font-display text-xl" aria-live="polite">
          {monthLabel}
        </h2>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            disabled={month <= minMonth}
            className="inline-flex size-11 items-center justify-center rounded-md hover:bg-sand disabled:opacity-30"
            aria-label="Previous month"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            disabled={month >= maxMonth}
            className="inline-flex size-11 items-center justify-center rounded-md hover:bg-sand disabled:opacity-30"
            aria-label="Next month"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <div ref={gridRef} role="grid" aria-labelledby="cal-month" className="mt-4 w-full" data-testid="month-calendar">
        <div role="row" className="grid grid-cols-7">
          {WEEKDAYS.map((d, i) => (
            <div key={d} role="columnheader" aria-label={WEEKDAYS_LONG[i]} className="pb-2 text-center text-xs font-medium uppercase tracking-wide text-slate">
              {d}
            </div>
          ))}
        </div>
        {weeks.map((row, ri) => (
          <div role="row" key={ri} className="grid grid-cols-7">
            {row.map((key, ci) => {
              if (!key) return <div role="gridcell" key={ci} />;
              const count = counts.get(key) ?? 0;
              const isPast = key < today;
              const available = count > 0;
              const isSelected = selected === key;
              const isToday = key === today;
              const dayLabel = `${label(key, { weekday: "long", month: "long", day: "numeric" })}, ${
                available ? `${count} time${count === 1 ? "" : "s"} available` : "no availability"
              }`;
              return (
                <div role="gridcell" key={key} aria-selected={isSelected} className="flex justify-center p-0.5">
                  <button
                    type="button"
                    data-date={key}
                    data-available={available}
                    tabIndex={key === focusKey ? 0 : -1}
                    aria-label={dayLabel}
                    aria-disabled={!available || undefined}
                    onKeyDown={(e) => onKeyDown(e, key)}
                    onFocus={() => onFocusChange(key)}
                    onClick={() => onSelect(key)}
                    className={cn(
                      "relative flex aspect-square w-full max-w-12 flex-col items-center justify-center rounded-lg text-[15px] tabular transition-colors",
                      available ? "font-semibold text-ink hover:bg-green-tint" : "font-normal text-slate/70",
                      isPast && "text-slate/40",
                      isToday && "ring-1 ring-brass",
                      isSelected && "bg-green text-white hover:bg-green",
                    )}
                  >
                    {Number(key.slice(8))}
                    {available && (
                      <span aria-hidden className={cn("absolute bottom-1.5 size-1 rounded-full", isSelected ? "bg-white" : "bg-green")} />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
