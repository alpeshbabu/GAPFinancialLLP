"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Clock, Loader2, Video } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { booking as copy, sensitiveNotice } from "@/content/site";
import { TurnstileField } from "@/components/marketing/turnstile-field";
import { useFormToken } from "@/components/marketing/use-form-token";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { describedBy, Field, Input, NativeSelect, Textarea } from "@/components/ui/field";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { formatDateShort, formatTime, timeZoneAbbr } from "@/lib/format";
import { bookingDetailsSchema, type BookingDetails } from "@/lib/validation/booking";
import { ENTITY_TYPES, ENTITY_TYPE_LABELS, REVENUE_BANDS, REVENUE_BAND_LABELS } from "@/lib/validation/common";
import { SlotPicker } from "./slot-picker";
import { useAvailability } from "./use-availability";

import { CONFIRMED_KEY } from "./constants";

const noopSubscribe = () => () => {};
function browserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

type ServiceOption = { value: string; label: string };
type Banner = { tone: "error" | "warning"; message: string; link?: { href: string; label: string } } | null;

export function BookingFlow({
  services,
  preselected,
  siteKey,
  advisor,
}: {
  services: ServiceOption[];
  preselected?: string;
  siteKey: string;
  advisor: { name: string; role: string; photo: string; expect: string[] };
}) {
  const router = useRouter();
  const { slots, latest, error, reload, refreshedAt } = useAvailability();
  // Defaults to the browser zone (FR-7); the visitor can override it.
  const detectedTz = useSyncExternalStore(noopSubscribe, browserTimeZone, () => null);
  const [tzOverride, setTimeZone] = useState<string | null>(null);
  const timeZone = tzOverride ?? detectedTz ?? "America/Los_Angeles";
  const [picked, setSelected] = useState<string | null>(null);
  // A selection that turned "booked" on refresh is dropped automatically (derived, not synced).
  const selectionLost = !!picked && !!slots && !slots.some((s) => s.start === picked && s.state === "available");
  const selected = selectionLost ? null : picked;
  const [step, setStep] = useState<1 | 2>(1);
  const [banner, setBanner] = useState<Banner>(null);
  const [live, setLive] = useState("");
  const [token, setToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const formToken = useFormToken("booking");
  const step1Heading = useRef<HTMLHeadingElement>(null);
  const step2Heading = useRef<HTMLHeadingElement>(null);

  const form = useForm<BookingDetails>({
    resolver: zodResolver(bookingDetailsSchema),
    shouldFocusError: true,
    defaultValues: { serviceInterest: (preselected as BookingDetails["serviceInterest"]) ?? undefined, website: "" },
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = form;

  useEffect(() => {
    track("book_started", { service: preselected });
  }, [preselected]);

  const refreshNote =
    selectionLost && step === 1
      ? "The time you selected is no longer available."
      : refreshedAt && step === 1
        ? `Available times updated at ${new Date(refreshedAt).toLocaleTimeString("en-US", { timeZone })}`
        : "";

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    (step === 1 ? step1Heading : step2Heading).current?.focus();
  }, [step]);

  const selectSlot = (start: string | null) => {
    setSelected(start);
    if (start) {
      setBanner(null);
      setLive(`${formatTime(new Date(start), timeZone)} selected`);
      track("slot_selected", { service: form.getValues("serviceInterest") });
    }
  };

  const summary = selected
    ? `${formatDateShort(new Date(selected), timeZone)} · ${formatTime(new Date(selected), timeZone)}–${formatTime(
        new Date(new Date(selected).getTime() + 3_600_000),
        timeZone,
      )} ${timeZoneAbbr(timeZone, new Date(selected))}`
    : null;

  const onSubmit = handleSubmit(async (values) => {
    if (!selected) return setStep(1);
    setBanner(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, slotStart: selected, clientTimezone: timeZone, formToken: await formToken.get(), turnstileToken: token }),
    }).catch(() => null);

    if (res?.status === 201) {
      const data = (await res.json()) as { id: string; slotStart: string; slotEnd: string; meetingUrl?: string; icsUrl: string; manageUrl: string };
      try {
        sessionStorage.setItem(
          CONFIRMED_KEY,
          JSON.stringify({ ...data, manageUrl: undefined, timeZone, service: values.serviceInterest }),
        );
      } catch {
        /* storage unavailable — the confirmation page falls back to generic copy */
      }
      router.push("/book/requested");
      return;
    }

    setCaptchaKey((k) => k + 1);
    setToken("");
    const body = (await res?.json().catch(() => null)) as { error?: { code: string; message: string; fields?: Record<string, string> } } | null;
    const code = body?.error?.code;
    if (code === "CAPTCHA_FAILED") void formToken.refresh();
    if (code === "SLOT_TAKEN" || code === "SLOT_UNAVAILABLE") {
      // Back to step 1, keep inputs, refresh slots (04 §5 flow 2).
      setSelected(null);
      setStep(1);
      setBanner({ tone: "error", message: copy.slotTakenMessage });
      setLive(copy.slotTakenMessage);
      void reload();
      return;
    }
    if (code === "BOOKING_LIMIT") {
      setBanner({
        tone: "warning",
        message: body!.error!.message,
        link: { href: "/contact", label: "Contact us about your existing bookings" },
      });
      return;
    }
    if (code === "VALIDATION_ERROR" && body?.error?.fields) {
      for (const [k, v] of Object.entries(body.error.fields)) setError(k as keyof BookingDetails, { message: v });
    }
    setBanner({
      tone: "error",
      message: res?.status === 429 ? "Too many attempts, please try again shortly." : (body?.error?.message ?? "Something went wrong. Please try again."),
    });
  });

  const errorCount = Object.keys(errors).length;

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <p aria-live="polite" className="sr-only" data-testid="live-region">
        {live || refreshNote}
      </p>

      {/* Left: consultation summary */}
      <aside className="lg:col-span-4">
        <div className="rounded-[12px] border border-line bg-white p-6 lg:sticky lg:top-28">
          <div className="flex items-center gap-4">
            <Image src={advisor.photo} alt="" width={56} height={70} className="h-14 w-14 rounded-full border border-line object-cover object-top" unoptimized={advisor.photo.endsWith(".svg")} />
            <div>
              <p className="font-display text-lg leading-tight">{advisor.name}</p>
              <p className="text-sm text-slate">{advisor.role}</p>
            </div>
          </div>
          <ul className="mt-5 space-y-2 text-[15px]">
            <li className="flex items-center gap-2">
              <Clock className="size-4 text-green" aria-hidden /> 60 minutes · Free
            </li>
            <li className="flex items-center gap-2">
              <Video className="size-4 text-green" aria-hidden /> Video call
            </li>
          </ul>
          {preselected && (
            <div className="mt-4">
              <Badge tone="green" data-testid="service-chip">
                {services.find((s) => s.value === preselected)?.label ?? "Something else"}
              </Badge>
            </div>
          )}
          <p className="mt-5 text-sm font-medium text-ink">What to expect</p>
          <ul className="mt-2 space-y-2 text-sm text-slate">
            {advisor.expect.map((e) => (
              <li key={e}>• {e}</li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="lg:col-span-8">
        <ol className="flex items-center gap-3 text-sm" aria-label="Progress">
          {["Choose a time", "Your details"].map((label, i) => {
            const n = (i + 1) as 1 | 2;
            return (
              <li key={label} className="flex items-center gap-2" aria-current={step === n ? "step" : undefined}>
                <span className={cn("inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold", step >= n ? "bg-green text-white" : "bg-sand text-slate")}>{n}</span>
                <span className={step === n ? "font-medium text-ink" : "text-slate"}>{label}</span>
                {i === 0 && <span aria-hidden className="mx-1 h-px w-8 bg-line" />}
              </li>
            );
          })}
        </ol>

        {banner && (
          <div
            role="alert"
            data-testid="booking-banner"
            className={cn("mt-6 flex gap-3 rounded-lg p-4 text-[15px]", banner.tone === "error" ? "bg-danger-tint text-danger" : "bg-warning-tint text-warning")}
          >
            <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div>
              <p className="font-medium">{banner.message}</p>
              {banner.link && (
                <Link href={banner.link.href} className="mt-1 inline-block underline">
                  {banner.link.label}
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Step 1 stays mounted (hidden) during step 2 so the chosen day/month survive a 409. */}
        <section aria-labelledby="step1-h" className="mt-6" hidden={step !== 1}>
            <h2 id="step1-h" ref={step1Heading} tabIndex={-1} className="sr-only">
              Step 1: Choose a time
            </h2>
            <SlotPicker
              slots={slots}
              error={error}
              onRetry={reload}
              latest={latest}
              timeZone={timeZone}
              onTimeZoneChange={setTimeZone}
              selected={selected}
              onSelect={selectSlot}
            />
            {/* Desktop continue */}
            <div className="mt-8 hidden justify-end lg:flex">
              <Button size="lg" disabled={!selected} onClick={() => setStep(2)}>
                Continue
              </Button>
            </div>
            {/* Mobile sticky bar */}
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 p-3 backdrop-blur lg:hidden">
              <div className="container-content flex items-center justify-between gap-3 !px-1">
                <span className="text-sm text-ink tabular">{summary ?? "Select a time"}</span>
                <Button disabled={!selected} onClick={() => setStep(2)}>
                  Continue
                </Button>
              </div>
            </div>
          </section>
        {step === 2 && (
          <section aria-labelledby="step2-h" className="mt-6">
            <h2 id="step2-h" ref={step2Heading} tabIndex={-1} className="font-display text-2xl outline-none">
              Your details
            </h2>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sand px-4 py-3 text-[15px]" data-testid="selected-summary">
              <span className="font-medium tabular">{summary}</span>
              <button type="button" className="font-medium text-green underline-offset-4 hover:underline" onClick={() => setStep(1)}>
                Change<span className="sr-only"> time</span>
              </button>
            </div>

            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5 pb-24 lg:pb-0" aria-describedby="book-privacy">
              {errorCount > 0 && (
                <div role="alert" className="rounded-lg bg-danger-tint p-4 text-sm text-danger">
                  Please fix {errorCount} field{errorCount > 1 ? "s" : ""} below.
                </div>
              )}
              <p id="book-privacy" className="rounded-lg bg-sand p-4 text-sm text-ink">
                {sensitiveNotice}
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="b-name" label="Name" required error={errors.name?.message}>
                  <Input id="b-name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={describedBy("b-name", { error: !!errors.name })} {...register("name")} />
                </Field>
                <Field id="b-email" label="Email" required error={errors.email?.message}>
                  <Input id="b-email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describedBy("b-email", { error: !!errors.email })} {...register("email")} />
                </Field>
                <Field id="b-phone" label="Phone" error={errors.phone?.message}>
                  <Input id="b-phone" type="tel" autoComplete="tel" {...register("phone")} />
                </Field>
                <Field id="b-company" label="Company" error={errors.company?.message}>
                  <Input id="b-company" autoComplete="organization" {...register("company")} />
                </Field>
              </div>
              <Field id="b-service" label="What would you like to discuss?" required error={errors.serviceInterest?.message}>
                <NativeSelect
                  id="b-service"
                  aria-invalid={!!errors.serviceInterest}
                  aria-describedby={describedBy("b-service", { error: !!errors.serviceInterest })}
                  {...register("serviceInterest")}
                >
                  <option value="">Choose a topic</option>
                  {services.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                  <option value="OTHER">Something else</option>
                </NativeSelect>
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="b-revenue" label="Annual revenue" error={errors.revenueBand?.message}>
                  <NativeSelect id="b-revenue" {...register("revenueBand", { setValueAs: (v) => v || undefined })}>
                    <option value="">Prefer not to say</option>
                    {REVENUE_BANDS.map((r) => (
                      <option key={r} value={r}>
                        {REVENUE_BAND_LABELS[r]}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field id="b-entity" label="Entity type" error={errors.entityType?.message}>
                  <NativeSelect id="b-entity" {...register("entityType", { setValueAs: (v) => v || undefined })}>
                    <option value="">Prefer not to say</option>
                    {ENTITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {ENTITY_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </div>
              <Field id="b-message" label="Anything we should know before the call?" help="Up to 1,000 characters." error={errors.message?.message}>
                <Textarea id="b-message" rows={4} maxLength={1000} aria-describedby={describedBy("b-message", { help: true, error: !!errors.message })} {...register("message")} />
              </Field>
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label htmlFor="b-website">Website</label>
                <input id="b-website" tabIndex={-1} autoComplete="off" {...register("website")} />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-start gap-3 text-[15px]">
                  <input type="checkbox" className="mt-1 size-4 accent-[var(--green)]" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? "b-consent-error" : undefined} {...register("consent")} />
                  <span>I agree to be contacted about this consultation, and I won&apos;t include SSNs or account numbers.</span>
                </label>
                {errors.consent && (
                  <p id="b-consent-error" className="text-sm font-medium text-danger">
                    {errors.consent.message}
                  </p>
                )}
              </div>
              <TurnstileField key={captchaKey} siteKey={siteKey} onToken={setToken} />
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
                  {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  Confirm booking
                </Button>
                <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                  Back
                </Button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
