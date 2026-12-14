"use client";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { sensitiveNotice } from "@/content/site";
import { Button, buttonVariants } from "@/components/ui/button";
import { describedBy, Field, Input, NativeSelect, Textarea } from "@/components/ui/field";
import { track } from "@/lib/analytics";
import { inquiryFormSchema, type InquiryForm } from "@/lib/validation/inquiry";
import { TurnstileField } from "./turnstile-field";
import { useFormToken } from "./use-form-token";

type Status = { kind: "idle" } | { kind: "success" } | { kind: "error"; message: string };

export function ContactForm({ services, siteKey }: { services: { value: string; label: string }[]; siteKey: string }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [token, setToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const formToken = useFormToken("inquiry");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InquiryForm>({
    resolver: zodResolver(inquiryFormSchema),
    shouldFocusError: true,
    defaultValues: { serviceInterest: undefined, website: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setStatus({ kind: "idle" });
    const res = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, formToken: await formToken.get(), turnstileToken: token }),
    }).catch(() => null);
    if (res?.status === 201) {
      track("contact_submitted", { service: values.serviceInterest });
      setStatus({ kind: "success" });
      return;
    }
    setCaptchaKey((k) => k + 1);
    setToken("");
    const body = (await res?.json().catch(() => null)) as { error?: { code: string; message: string; fields?: Record<string, string> } } | null;
    if (body?.error?.code === "CAPTCHA_FAILED") void formToken.refresh();
    if (res?.status === 429) return setStatus({ kind: "error", message: "Too many attempts, please try again shortly." });
    if (body?.error?.fields) {
      for (const [k, v] of Object.entries(body.error.fields)) setError(k as keyof InquiryForm, { message: v });
    }
    setStatus({ kind: "error", message: body?.error?.message ?? "Something went wrong. Please try again or email us." });
  });

  if (status.kind === "success") {
    return (
      <div role="status" className="rounded-[12px] border border-line bg-green-tint p-8">
        <CheckCircle2 className="size-8 text-green" aria-hidden />
        <h2 className="mt-4 text-2xl">Thanks — we&apos;ll reply within one business day.</h2>
        <p className="mt-2 text-[15px] text-slate">Want to talk sooner? Pick a time that suits you.</p>
        <Link href="/book" className={buttonVariants({ className: "mt-6" })}>
          Book a consultation
        </Link>
      </div>
    );
  }

  const errorCount = Object.keys(errors).length;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5" aria-describedby="contact-privacy">
      {errorCount > 0 && (
        <div role="alert" className="rounded-lg bg-danger-tint p-4 text-sm text-danger">
          Please fix {errorCount} field{errorCount > 1 ? "s" : ""} below.
        </div>
      )}
      {status.kind === "error" && (
        <div role="alert" className="rounded-lg bg-danger-tint p-4 text-sm font-medium text-danger">
          {status.message}
        </div>
      )}
      <p id="contact-privacy" className="rounded-lg bg-sand p-4 text-sm text-ink">
        {sensitiveNotice}
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="c-name" label="Name" required error={errors.name?.message}>
          <Input id="c-name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={describedBy("c-name", { error: !!errors.name })} {...register("name")} />
        </Field>
        <Field id="c-email" label="Email" required error={errors.email?.message}>
          <Input id="c-email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describedBy("c-email", { error: !!errors.email })} {...register("email")} />
        </Field>
        <Field id="c-phone" label="Phone" error={errors.phone?.message}>
          <Input id="c-phone" type="tel" autoComplete="tel" {...register("phone")} />
        </Field>
        <Field id="c-company" label="Company" error={errors.company?.message}>
          <Input id="c-company" autoComplete="organization" {...register("company")} />
        </Field>
      </div>
      <Field id="c-service" label="What can we help with?" required error={errors.serviceInterest?.message}>
        <NativeSelect id="c-service" aria-invalid={!!errors.serviceInterest} aria-describedby={describedBy("c-service", { error: !!errors.serviceInterest })} defaultValue="" {...register("serviceInterest")}>
          <option value="" disabled>
            Choose a topic
          </option>
          {services.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
          <option value="OTHER">Something else</option>
        </NativeSelect>
      </Field>
      <Field id="c-message" label="Message" required help="20–2,000 characters." error={errors.message?.message}>
        <Textarea id="c-message" rows={6} aria-invalid={!!errors.message} aria-describedby={describedBy("c-message", { help: true, error: !!errors.message })} {...register("message")} />
      </Field>
      {/* Honeypot — hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>
      <div className="space-y-1.5">
        <label className="flex items-start gap-3 text-[15px]">
          <input type="checkbox" className="mt-1 size-4 accent-[var(--green)]" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? "c-consent-error" : undefined} {...register("consent")} />
          <span>I agree to be contacted about my inquiry, and I won&apos;t include SSNs or account numbers.</span>
        </label>
        {errors.consent && (
          <p id="c-consent-error" className="text-sm font-medium text-danger">
            {errors.consent.message}
          </p>
        )}
      </div>
      <TurnstileField key={captchaKey} siteKey={siteKey} onToken={setToken} />
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Send message
      </Button>
    </form>
  );
}
