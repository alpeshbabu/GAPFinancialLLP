import { Button, Section, Text } from "@react-email/components";
import { serviceLabel } from "@/content/site";
import type { ServiceSlugEnum } from "@/lib/validation/common";
import { EmailLayout, button, h1, muted, p } from "./layout";

export function InquiryNoticeEmail({
  i,
  adminUrl,
}: {
  i: { name: string; email: string; phone?: string | null; company?: string | null; serviceInterest: ServiceSlugEnum; message: string };
  adminUrl: string;
}) {
  const rows: [string, string | null | undefined][] = [
    ["Name", i.name],
    ["Email", i.email],
    ["Phone", i.phone],
    ["Company", i.company],
    ["Service interest", serviceLabel(i.serviceInterest)],
  ];
  return (
    <EmailLayout preview={`New inquiry from ${i.name}`}>
      <Text style={h1}>New website inquiry</Text>
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <Text key={k} style={{ ...p, margin: "0 0 6px" }}>
            <strong>{k}:</strong> {v}
          </Text>
        ))}
      <Text style={{ ...p, whiteSpace: "pre-wrap", backgroundColor: "#F5EFE6", padding: 12, borderRadius: 8 }}>{i.message}</Text>
      <Section>
        <Button href={adminUrl} style={button}>
          Open inquiries
        </Button>
      </Section>
    </EmailLayout>
  );
}

export function PasswordEmail({ name, url, setup }: { name: string; url: string; setup: boolean }) {
  return (
    <EmailLayout preview={setup ? "Set your GAP Financial admin password" : "Reset your GAP Financial admin password"}>
      <Text style={h1}>{setup ? `Welcome, ${name}` : "Reset your password"}</Text>
      <Text style={p}>
        {setup
          ? "Choose a password for the GAP Financial admin portal. After that you'll sign in with your email and password."
          : "Someone (hopefully you) asked to reset your GAP Financial admin password. If it wasn't you, ignore this email; your password stays the same."}
      </Text>
      <Section style={{ margin: "12px 0 16px" }}>
        <Button href={url} style={button}>
          {setup ? "Set my password" : "Choose a new password"}
        </Button>
      </Section>
      <Text style={muted}>This link works once and expires in 1 hour. {url}</Text>
    </EmailLayout>
  );
}
