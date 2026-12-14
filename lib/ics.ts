import { createEvent, type DateArray } from "ics";

export type IcsMethod = "PUBLISH" | "REQUEST" | "CANCEL";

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
  /** PUBLISH (default) for the client's copy; REQUEST/CANCEL for the firm's invitation (attendees). */
  method?: IcsMethod;
  attendees?: { name?: string; email: string }[];
};

function toUtcArray(d: Date): DateArray {
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()];
}

/** RFC 5545 invite. DTSTART/DTEND are emitted in UTC (…Z). */
export function buildIcs(input: IcsInput): string {
  const method = input.method ?? (input.cancelled ? "CANCEL" : "PUBLISH");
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
    method,
    organizer: input.organizerEmail ? { name: "GAP Financial", email: input.organizerEmail } : undefined,
    attendees: input.attendees?.map((a) => ({ name: a.name ?? a.email, email: a.email, rsvp: false, partstat: "ACCEPTED", role: "REQ-PARTICIPANT" })),
    productId: "gapfinancial/booking",
  });
  if (error || !value) throw error ?? new Error("Could not build ICS");
  return value;
}
