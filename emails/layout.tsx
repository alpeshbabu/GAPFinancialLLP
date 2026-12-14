import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";
import { firm } from "@/content/site";

// Email clients don't support CSS variables; these mirror the tokens in app/globals.css.
export const brand = {
  ink: "#0F1E33",
  green: "#1F5F4A",
  sand: "#F5EFE6",
  brass: "#B08A4E",
  slate: "#5B6675",
};

export function EmailLayout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: brand.sand, fontFamily: "Helvetica, Arial, sans-serif", color: brand.ink, margin: 0 }}>
        <Container style={{ maxWidth: 560, margin: "0 auto", padding: "32px 16px" }}>
          <Text style={{ fontFamily: "Georgia, serif", fontSize: 22, fontWeight: 600, margin: "0 0 16px" }}>
            <span style={{ color: brand.green }}>GAP</span> Financial
          </Text>
          <Section style={{ backgroundColor: "#ffffff", borderRadius: 12, padding: "28px 24px" }}>{children}</Section>
          <Hr style={{ borderColor: brand.brass, margin: "24px 0 12px" }} />
          <Text style={{ fontSize: 12, color: brand.slate, lineHeight: "18px", margin: 0 }}>
            © {firm.legalName} · {firm.licensingStatement}
            <br />
            {firm.addressText}
            <br />
            {firm.serviceArea}. Please don&apos;t reply with SSNs, tax IDs or account numbers.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export const h1 = { fontFamily: "Georgia, serif", fontSize: 22, margin: "0 0 12px", color: brand.ink } as const;
export const p = { fontSize: 15, lineHeight: "23px", margin: "0 0 14px", color: brand.ink } as const;
export const muted = { fontSize: 13, lineHeight: "20px", color: brand.slate, margin: "0 0 10px" } as const;
export const button = {
  backgroundColor: brand.green,
  color: "#ffffff",
  padding: "12px 18px",
  borderRadius: 8,
  fontSize: 15,
  textDecoration: "none",
  display: "inline-block",
} as const;
