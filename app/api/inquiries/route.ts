import { createElement } from "react";
import { after, NextResponse } from "next/server";
import { InquiryNoticeEmail } from "@/emails/admin-emails";
import { serviceLabel } from "@/content/site";
import { apiError, clientIp, readJson, siteUrl, validationError } from "@/lib/api";
import { hashIp } from "@/lib/booking/tokens";
import { prisma } from "@/lib/db";
import { firmRecipients, sendEmail } from "@/lib/email";
import { botCheck } from "@/lib/bot-check";
import { rateLimit } from "@/lib/rate-limit";
import { inquiryCreateSchema } from "@/lib/validation/inquiry";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!(await rateLimit("inquiries", ip))) return apiError(429, "RATE_LIMITED", "Too many attempts, please try again shortly.");

  const parsed = inquiryCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  // Honeypot: silently accept, store nothing, send nothing.
  if (input.website) return NextResponse.json({ ok: true }, { status: 201 });

  const bot = await botCheck("inquiry", { formToken: input.formToken, turnstileToken: input.turnstileToken, ip });
  if (!bot.ok) {
    console.log(JSON.stringify({ level: "info", event: "spam_check_failed", scope: "inquiry", reason: bot.reason }));
    return apiError(400, "CAPTCHA_FAILED", bot.message);
  }

  const inquiry = await prisma.inquiry.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      company: input.company ?? null,
      serviceInterest: input.serviceInterest,
      message: input.message,
      ipHash: hashIp(ip),
      userAgent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
    },
  });
  console.log(JSON.stringify({ level: "info", event: "inquiry_created", inquiryId: inquiry.id }));

  after(async () => {
    const r = await sendEmail({
      to: firmRecipients(),
      subject: `New inquiry: ${serviceLabel(inquiry.serviceInterest)}`,
      react: createElement(InquiryNoticeEmail, { i: inquiry, adminUrl: `${siteUrl()}/admin/inquiries` }),
      tag: "firm-inquiry-notice",
    });
    await prisma.inquiry.update({ where: { id: inquiry.id }, data: { emailStatus: r.ok ? "SENT" : "FAILED" } });
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
