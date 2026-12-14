import { Button, Link, Section, Text } from "@react-email/components";
import { booking as bookingCopy, bookingRequested, firm, prepareByService, serviceLabel } from "@/content/site";
import { formatSlotWithFirm } from "@/lib/format";
import type { ServiceSlugEnum } from "@/lib/validation/common";
import { EmailLayout, button, h1, muted, p } from "./layout";

export type BookingEmailData = {
  name: string;
  slotStart: Date;
  slotEnd: Date;
  clientTimezone: string;
  firmTimezone: string;
  serviceInterest: ServiceSlugEnum;
  meetingUrl: string | null;
  manageUrl: string;
};

function When({ b }: { b: BookingEmailData }) {
  return (
    <Text style={{ ...p, fontWeight: 600, backgroundColor: "#F5EFE6", padding: "12px 14px", borderRadius: 8 }}>
      {formatSlotWithFirm(b.slotStart, b.slotEnd, b.clientTimezone, b.firmTimezone)}
    </Text>
  );
}

function Meeting({ url }: { url: string | null }) {
  if (!url) return <Text style={p}>We&apos;ll email the video link before the call.</Text>;
  return (
    <Text style={p}>
      Video call link: <Link href={url}>{url}</Link>
    </Text>
  );
}

export function BookingConfirmationEmail({ b }: { b: BookingEmailData }) {
  const first = b.name.split(" ")[0];
  return (
    <EmailLayout preview="Your free consultation with GAP Financial is confirmed">
      <Text style={h1}>You&apos;re booked, {first}.</Text>
      <Text style={p}>Your free 60-minute consultation about {serviceLabel(b.serviceInterest)} is confirmed.</Text>
      <When b={b} />
      <Meeting url={b.meetingUrl} />
      <Text style={{ ...p, fontWeight: 600, marginBottom: 6 }}>What to prepare</Text>
      {prepareByService[b.serviceInterest].map((item) => (
        <Text key={item} style={{ ...p, margin: "0 0 6px" }}>
          • {item}
        </Text>
      ))}
      <Section style={{ margin: "18px 0 8px" }}>
        <Button href={b.manageUrl} style={button}>
          Reschedule or cancel
        </Button>
      </Section>
      <Text style={muted}>The calendar invite is attached. Need help? Email {firm.email}.</Text>
    </EmailLayout>
  );
}

export function BookingReminderEmail({ b }: { b: BookingEmailData }) {
  return (
    <EmailLayout preview="Reminder: your GAP Financial consultation is tomorrow">
      <Text style={h1}>See you tomorrow</Text>
      <Text style={p}>A quick reminder of your free consultation:</Text>
      <When b={b} />
      <Meeting url={b.meetingUrl} />
      <Section style={{ margin: "18px 0 8px" }}>
        <Button href={b.manageUrl} style={button}>
          Reschedule or cancel
        </Button>
      </Section>
    </EmailLayout>
  );
}

export function BookingCancelledEmail({ b, rebookUrl, byFirm }: { b: BookingEmailData; rebookUrl: string; byFirm: boolean }) {
  return (
    <EmailLayout preview="Your GAP Financial consultation was cancelled">
      <Text style={h1}>Your consultation was cancelled</Text>
      <Text style={p}>
        {byFirm
          ? "We're sorry — we had to cancel the consultation below. We'd still love to talk."
          : "As requested, we've cancelled the consultation below."}
      </Text>
      <When b={b} />
      <Section style={{ margin: "18px 0 8px" }}>
        <Button href={rebookUrl} style={button}>
          Book a new time
        </Button>
      </Section>
    </EmailLayout>
  );
}

export function BookingRescheduledEmail({ b, previousStart, previousEnd, pending = false }: { b: BookingEmailData; previousStart: Date; previousEnd: Date; pending?: boolean }) {
  return (
    <EmailLayout preview={pending ? "Your consultation request has a new time" : "Your GAP Financial consultation has a new time"}>
      <Text style={h1}>{pending ? "Your request has a new time" : "Your consultation has moved"}</Text>
      <Text style={{ ...muted, textDecoration: "line-through" }}>
        {formatSlotWithFirm(previousStart, previousEnd, b.clientTimezone, b.firmTimezone)}
      </Text>
      <When b={b} />
      {pending ? <Text style={p}>{bookingRequested.emailBody}</Text> : <Meeting url={b.meetingUrl} />}
      {!pending && <Text style={muted}>An updated calendar invite is attached.</Text>}
      <Section style={{ margin: "18px 0 8px" }}>
        <Button href={b.manageUrl} style={button}>
          Manage booking
        </Button>
      </Section>
    </EmailLayout>
  );
}

export type FirmBookingData = BookingEmailData & {
  id: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  revenueBand?: string | null;
  entityType?: string | null;
  message?: string | null;
  adminUrl: string;
};

export function FirmBookingNoticeEmail({
  b,
  kind,
  previousStart,
  reviewUrl,
}: {
  b: FirmBookingData;
  kind: "new" | "confirmed" | "cancelled" | "rescheduled";
  previousStart?: Date;
  /** For a rescheduled request that is still awaiting confirmation. */
  reviewUrl?: string;
}) {
  const heading = {
    new: "New consultation booked",
    confirmed: "Consultation confirmed — invitation attached",
    cancelled: "Consultation cancelled",
    rescheduled: reviewUrl ? "Consultation request rescheduled — still awaiting your confirmation" : "Consultation rescheduled",
  }[kind];
  const rows: [string, string | null | undefined][] = [
    ["When", formatSlotWithFirm(b.slotStart, b.slotEnd, b.firmTimezone, b.firmTimezone)],
    ["Client time zone", b.clientTimezone],
    ["Name", b.name],
    ["Email", b.email],
    ["Phone", b.phone],
    ["Company", b.company],
    ["Service interest", serviceLabel(b.serviceInterest)],
    ["Revenue band", b.revenueBand],
    ["Entity type", b.entityType],
    ["Message", b.message],
  ];
  return (
    <EmailLayout preview={heading}>
      <Text style={h1}>{heading}</Text>
      {previousStart && (
        <Text style={muted}>Previously: {formatSlotWithFirm(previousStart, previousStart, b.firmTimezone, b.firmTimezone)}</Text>
      )}
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <Text key={k} style={{ ...p, margin: "0 0 6px" }}>
            <strong>{k}:</strong> {v}
          </Text>
        ))}
      <Section style={{ margin: "18px 0 0" }}>
        {reviewUrl && (
          <Button href={`${reviewUrl}&action=confirm`} style={{ ...button, marginRight: 10 }}>
            Review request
          </Button>
        )}
        <Button href={b.adminUrl} style={button}>
          Open in admin
        </Button>
      </Section>
    </EmailLayout>
  );
}

/** Client: the request was received and is awaiting the firm's confirmation (FR-8). */
export function BookingRequestedEmail({ b }: { b: BookingEmailData }) {
  const first = b.name.split(" ")[0];
  return (
    <EmailLayout preview="We received your consultation request">
      <Text style={h1}>Thanks, {first} — we got your request.</Text>
      <Text style={p}>You asked for a free 60-minute consultation about {serviceLabel(b.serviceInterest)}:</Text>
      <When b={b} />
      <Text style={p}>{bookingRequested.emailBody}</Text>
      <Section style={{ margin: "18px 0 8px" }}>
        <Button href={b.manageUrl} style={button}>
          Change or withdraw the request
        </Button>
      </Section>
      <Text style={muted}>Questions? Email {firm.email}.</Text>
    </EmailLayout>
  );
}

/** Client: the firm could not confirm the requested time. */
export function BookingDeclinedEmail({ b, rebookUrl }: { b: BookingEmailData; rebookUrl: string }) {
  return (
    <EmailLayout preview="We couldn't confirm that time — please pick another">
      <Text style={h1}>That time didn&apos;t work out</Text>
      <Text style={p}>We&apos;re sorry — we couldn&apos;t confirm your consultation request for the time below. We&apos;d still love to talk, so please pick another time that suits you.</Text>
      <When b={b} />
      <Section style={{ margin: "18px 0 8px" }}>
        <Button href={rebookUrl} style={button}>
          Pick another time
        </Button>
      </Section>
      <Text style={muted}>Questions? Email {firm.email}.</Text>
    </EmailLayout>
  );
}

/** Firm: a new request to confirm or decline, with one-click review links (FR-9). */
export function FirmBookingRequestEmail({ b, reviewUrl }: { b: FirmBookingData; reviewUrl: string }) {
  const rows: [string, string | null | undefined][] = [
    ["When", formatSlotWithFirm(b.slotStart, b.slotEnd, b.firmTimezone, b.firmTimezone)],
    ["Client time zone", b.clientTimezone],
    ["Name", b.name],
    ["Email", b.email],
    ["Phone", b.phone],
    ["Company", b.company],
    ["Service interest", serviceLabel(b.serviceInterest)],
    ["Revenue band", b.revenueBand],
    ["Entity type", b.entityType],
    ["Message", b.message],
  ];
  return (
    <EmailLayout preview="New consultation request — please confirm or decline">
      <Text style={h1}>New consultation request</Text>
      <Text style={p}>
        The slot is held until you decide. {bookingCopy.advisorName.split(",")[0]}&apos;s calendar invitation is sent when you confirm.
      </Text>
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <Text key={k} style={{ ...p, margin: "0 0 6px" }}>
            <strong>{k}:</strong> {v}
          </Text>
        ))}
      <Section style={{ margin: "18px 0 0" }}>
        <Button href={`${reviewUrl}&action=confirm`} style={{ ...button, marginRight: 10 }}>
          Confirm request
        </Button>
        <Button href={`${reviewUrl}&action=decline`} style={{ ...button, backgroundColor: "#6B7280" }}>
          Decline
        </Button>
      </Section>
      <Text style={{ ...muted, marginTop: 14 }}>
        <Link href={b.adminUrl}>Open in admin</Link>
      </Text>
    </EmailLayout>
  );
}
