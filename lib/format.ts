/** Display helpers shared by server and client. All take explicit time zones. */

export function formatTime(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(d);
}

export function formatDateLong(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(d);
}

export function formatDateShort(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", month: "short", day: "numeric" }).format(d);
}

/** "Eastern Time (New York)" style label. */
export function timeZoneLabel(timeZone: string, at: Date = new Date(0)): string {
  try {
    const generic = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longGeneric" })
      .formatToParts(at)
      .find((p) => p.type === "timeZoneName")?.value;
    const city = timeZone.split("/").pop()?.replace(/_/g, " ");
    return generic && city ? `${generic} (${city})` : timeZone;
  } catch {
    return timeZone;
  }
}

export function timeZoneAbbr(timeZone: string, at: Date): string {
  return (
    new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" }).formatToParts(at).find((p) => p.type === "timeZoneName")
      ?.value ?? ""
  );
}

/** "Tuesday, March 10, 2026 · 12:00 PM – 1:00 PM EDT" */
export function formatSlotRange(start: Date, end: Date, timeZone: string): string {
  return `${formatDateLong(start, timeZone)} · ${formatTime(start, timeZone)} – ${formatTime(end, timeZone)} ${timeZoneAbbr(timeZone, start)}`;
}

/** Client TZ with Pacific (firm) in parentheses when different. */
export function formatSlotWithFirm(start: Date, end: Date, clientTz: string, firmTz: string): string {
  const main = formatSlotRange(start, end, clientTz);
  if (clientTz === firmTz) return main;
  return `${main} (${formatTime(start, firmTz)} ${timeZoneAbbr(firmTz, start)})`;
}

export function minutesToHHMM(m: number): string {
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function hhmmToMinutes(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + (m || 0);
}
