import { z } from "zod";
import { SERVICE_SLUGS, companyField, consentField, emailField, honeypotField, nameField, phoneField } from "./common";

export const inquiryFormSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  company: companyField,
  serviceInterest: z.enum(SERVICE_SLUGS, { error: "Please choose a topic" }),
  message: z
    .string()
    .trim()
    .min(20, "Please write at least 20 characters")
    .max(2000, "Please keep it under 2,000 characters"),
  consent: consentField,
  website: honeypotField,
});
export type InquiryForm = z.input<typeof inquiryFormSchema>;

export const inquiryCreateSchema = inquiryFormSchema.extend({
  /** Signed form-timing token from GET /api/form-token (lib/form-token.ts). */
  formToken: z.string().max(256).optional().default(""),
  /** Only checked when Turnstile is configured. */
  turnstileToken: z.string().max(4096).optional().default(""),
});
