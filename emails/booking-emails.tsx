import { Button, Link, Section, Text } from "@react-email/components";
import { firm, prepareByService, serviceLabel } from "@/content/site";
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

export function BookingRescheduledEmail({ b, previousStart, previousEnd }: { b: BookingEmailData; previousStart: Date; previousEnd: Date }) {
  return (
    <EmailLayout preview="Your GAP Financial consultation has a new time">
      <Text style={h1}>Your consultation has moved</Text>
      <Text style={{ ...muted, textDecoration: "line-through" }}>
        {formatSlotWithFirm(previousStart, previousEnd, b.clientTimezone, b.firmTimezone)}
      </Text>
      <When b={b} />
      <Meeting url={b.meetingUrl} />
      <Text style={muted}>An updated calendar invite is attached.</Text>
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
}: {
  b: FirmBookingData;
  kind: "new" | "cancelled" | "rescheduled";
  previousStart?: Date;
}) {
  const heading = { new: "New consultation booked", cancelled: "Consultation cancelled", rescheduled: "Consultation rescheduled" }[kind];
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
        <Button href={b.adminUrl} style={button}>
          Open in admin
        </Button>
      </Section>
    </EmailLayout>
  );
}
