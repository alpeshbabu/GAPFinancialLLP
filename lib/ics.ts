import { createEvent, type DateArray } from "ics";

export type IcsInput = {
  uid: string; // booking id — stable across reschedules
  sequence: number;
  start: Date;
  end: Date;
  title: string;
  description: string;
  meetingUrl?: string | null;
  organizerEmail?: string;
  cancelled?: boolean;
};

function toUtcArray(d: Date): DateArray {
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()];
}

/** RFC 5545 invite. DTSTART/DTEND are emitted in UTC (…Z). */
export function buildIcs(input: IcsInput): string {
  const { error, value } = createEvent({
    uid: `${input.uid}@gapfinancial`,
    sequence: input.sequence,
    start: toUtcArray(input.start),
    startInputType: "utc",
    startOutputType: "utc",
    end: toUtcArray(input.end),
    endInputType: "utc",
    endOutputType: "utc",
    title: input.title,
    description: input.description,
    location: input.meetingUrl ?? undefined,
    url: input.meetingUrl ?? undefined,
    status: input.cancelled ? "CANCELLED" : "CONFIRMED",
    method: input.cancelled ? "CANCEL" : "PUBLISH",
    organizer: input.organizerEmail ? { name: "GAP Financial", email: input.organizerEmail } : undefined,
    productId: "gapfinancial/booking",
  });
  if (error || !value) throw error ?? new Error("Could not build ICS");
  return value;
}
