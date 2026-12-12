type LinkInput = { start: Date; end: Date; title: string; description: string; meetingUrl?: string | null };

/** Google Calendar "add event" link-out. */
export function googleCalendarUrl(input: LinkInput): string {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${f(input.start)}/${f(input.end)}`,
    details: input.description,
    location: input.meetingUrl ?? "",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
