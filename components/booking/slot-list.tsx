"use client";
import { Check } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { ApiSlot } from "./use-availability";

/**
 * Slot radiogroup (SCR-10). Booked slots: gray fill, struck-through time, "Booked" badge,
 * aria-disabled, and ignored by click/Enter/Space (CLAUDE.md §3.2).
 */
export function SlotList({
  slots,
  timeZone,
  selected,
  onSelect,
  currentStart,
  labelledBy,
}: {
  slots: ApiSlot[];
  timeZone: string;
  selected: string | null;
  onSelect: (start: string) => void;
  /** Reschedule: the client's current slot, shown but not selectable. */
  currentStart?: string;
  labelledBy: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const firstSelectable = slots.find((s) => s.state === "available" && s.start !== currentStart)?.start;
  const tabStop = selected ?? firstSelectable ?? slots[0]?.start;

  const focusAt = (i: number) => {
    const items = ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    if (!items?.length) return;
    items[(i + items.length) % items.length].focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number, slot: ApiSlot, disabled: boolean) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      focusAt(i + 1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!disabled) onSelect(slot.start);
    }
  };

  return (
    <div ref={ref} role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-2 gap-2 lg:grid-cols-1" data-testid="slot-list">
      {slots.map((slot, i) => {
        const time = formatTime(new Date(slot.start), timeZone);
        const booked = slot.state === "booked";
        const isCurrent = slot.start === currentStart;
        const disabled = booked || isCurrent;
        const isSelected = selected === slot.start;
        const aria = booked ? `${time}, booked, unavailable` : isCurrent ? `${time}, your current time` : time;
        return (
          <button
            key={slot.start}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-disabled={disabled || undefined}
            aria-label={aria}
            data-state={booked ? "booked" : isCurrent ? "current" : "available"}
            data-start={slot.start}
            tabIndex={slot.start === tabStop ? 0 : -1}
            onClick={() => {
              if (!disabled) onSelect(slot.start);
            }}
            onKeyDown={(e) => onKeyDown(e, i, slot, disabled)}
            className={cn(
              "flex min-h-12 w-full items-center justify-between gap-2 rounded-lg border px-4 text-left text-[15px] tabular transition-colors",
              booked && "slot-booked border-transparent",
              isCurrent && "cursor-not-allowed border-dashed border-brass bg-sand text-ink",
              !disabled && !isSelected && "border-ink bg-white text-ink hover:border-green hover:text-green",
              isSelected && "border-green bg-green text-white",
            )}
          >
            <span className="slot-time font-medium">{time}</span>
            {booked && (
              <span aria-hidden className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-medium text-booked-fg">
                Booked
              </span>
            )}
            {isCurrent && (
              <span aria-hidden className="text-xs font-medium text-brass-deep">
                Your current time
              </span>
            )}
            {isSelected && <Check className="size-4" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}
