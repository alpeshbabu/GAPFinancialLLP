"use client";
import { useId, useMemo, useState } from "react";
import { timeZoneLabel } from "@/lib/format";

const COMMON = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
];

function allZones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf(k: string): string[] }).supportedValuesOf("timeZone");
  } catch {
    return COMMON;
  }
}

/** "Times shown in Eastern Time (New York) · Change" + searchable zone picker. */
export function TimezoneSelect({ value, onChange }: { value: string; onChange: (tz: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const id = useId();
  const zones = useMemo(() => {
    const rest = allZones().filter((z) => !COMMON.includes(z));
    const filter = (z: string) => !q || z.toLowerCase().replace(/_/g, " ").includes(q.toLowerCase()) || timeZoneLabel(z).toLowerCase().includes(q.toLowerCase());
    return { common: COMMON.filter(filter), rest: rest.filter(filter) };
  }, [q]);

  return (
    <div className="text-sm text-slate">
      <p data-testid="timezone-label">
        Times shown in <span className="font-medium text-ink">{timeZoneLabel(value)}</span>
        <span aria-hidden> · </span>
        <button type="button" className="font-medium text-green underline-offset-4 hover:underline" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          Change<span className="sr-only"> time zone</span>
        </button>
      </p>
      {open && (
        <div id={id} className="mt-3 space-y-2 rounded-lg border border-line bg-white p-3">
          <label htmlFor={`${id}-q`} className="block text-xs font-medium text-ink">
            Search time zones
          </label>
          <input
            id={`${id}-q`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="e.g. Chicago"
            className="w-full rounded-md border border-line px-3 py-2 text-ink"
          />
          <label htmlFor={`${id}-sel`} className="sr-only">
            Time zone
          </label>
          <select
            id={`${id}-sel`}
            value={value}
            size={6}
            onChange={(e) => {
              onChange(e.target.value);
              setOpen(false);
              setQ("");
            }}
            className="w-full rounded-md border border-line p-1 text-ink"
          >
            {zones.common.length > 0 && (
              <optgroup label="United States">
                {zones.common.map((z) => (
                  <option key={z} value={z}>
                    {timeZoneLabel(z)}
                  </option>
                ))}
              </optgroup>
            )}
            {zones.rest.length > 0 && (
              <optgroup label="All time zones">
                {zones.rest.map((z) => (
                  <option key={z} value={z}>
                    {z.replace(/_/g, " ")}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
      )}
    </div>
  );
}
