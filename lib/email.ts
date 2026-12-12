import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { render } from "@react-email/render";
import type { ReactElement } from "react";
import { Resend } from "resend";

export type EmailAttachment = { filename: string; content: string; contentType?: string };

export type EmailMessage = {
  to: string[];
  subject: string;
  react: ReactElement;
  attachments?: EmailAttachment[];
  /** Tag for logs / capture (never PII). */
  tag: string;
};

export type SendResult = { ok: boolean; attempts: number };

type CapturedEmail = {
  to: string[];
  subject: string;
  html: string;
  text: string;
  attachments: EmailAttachment[];
  tag: string;
  at: string;
};

// Dev/test capture only — excluded from file tracing so deployments stay small.
const OUTBOX_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), process.env.EMAIL_OUTBOX_DIR ?? ".outbox");

/**
 * Transport selection:
 *  - EMAIL_TRANSPORT=fail     → always fails (e2e: email-failure scenario)
 *  - RESEND_API_KEY set       → Resend
 *  - otherwise                → capture to .outbox/*.json (local dev + e2e)
 */
function transport(): "resend" | "capture" | "fail" {
  if (process.env.EMAIL_TRANSPORT === "fail") return "fail";
  if (process.env.EMAIL_TRANSPORT === "capture") return "capture";
  return process.env.RESEND_API_KEY ? "resend" : "capture";
}

let resend: Resend | null = null;

async function deliver(msg: EmailMessage, html: string, text: string): Promise<void> {
  const t = transport();
  if (t === "fail") throw new Error("Email transport configured to fail");
  // E2E hook (never in production): recipients at fail.test simulate a provider error.
  if (process.env.EMAIL_TEST_HOOKS === "1" && process.env.NODE_ENV !== "production" && msg.to.some((e) => e.endsWith("@fail.test"))) {
    throw new Error("Simulated provider error");
  }
  if (t === "capture") {
    const captured: CapturedEmail = {
      to: msg.to,
      subject: msg.subject,
      html,
      text,
      attachments: msg.attachments ?? [],
      tag: msg.tag,
      at: new Date().toISOString(),
    };
    await mkdir(OUTBOX_DIR, { recursive: true });
    const file = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${msg.tag}.json`;
    await writeFile(path.join(OUTBOX_DIR, file), JSON.stringify(captured, null, 2));
    if (process.env.NODE_ENV !== "production") console.log(`[email:capture] ${msg.tag} → .outbox/${file}`);
    return;
  }
  resend ??= new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "GAP Financial <hello@example.com>",
    to: msg.to,
    subject: msg.subject,
    html,
    text,
    attachments: msg.attachments?.map((a) => ({
      filename: a.filename,
      content: Buffer.from(a.content).toString("base64"),
      contentType: a.contentType,
    })),
  });
  if (error) throw new Error(`Resend error: ${error.name}`);
}

/** Render + send, retrying once on failure (NFR-7). Never throws. */
export async function sendEmail(msg: EmailMessage): Promise<SendResult> {
  if (msg.to.length === 0) return { ok: true, attempts: 0 };
  const html = await render(msg.react);
  const text = await render(msg.react, { plainText: true });
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await deliver(msg, html, text);
      return { ok: true, attempts: attempt };
    } catch (err) {
      console.error(
        JSON.stringify({ level: "error", event: "email_send_failed", tag: msg.tag, attempt, reason: String((err as Error).message) }),
      );
    }
  }
  return { ok: false, attempts: 2 };
}

export function firmRecipients(): string[] {
  return (process.env.BOOKING_NOTIFY_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}
