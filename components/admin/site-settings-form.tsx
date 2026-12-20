"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { sendJson } from "@/lib/admin-fetch";

export type SiteSettingsValues = {
  phone: string;
  email: string;
  hours: string;
  announcement: string;
  announcementActive: boolean;
  clientPortalUrl: string;
};

export function SiteSettingsForm({ initial, defaults }: { initial: SiteSettingsValues; defaults: { phone: string; email: string; hours: string } }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof SiteSettingsValues>(k: K, val: SiteSettingsValues[K]) => setV((s) => ({ ...s, [k]: val }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await sendJson("/api/admin/site-settings", "PUT", v);
    setBusy(false);
    setErrors(res.fields);
    setMessage(res.ok ? { ok: true, text: "Saved. The public site is updated." } : { ok: false, text: res.message ?? "Couldn't save." });
    if (res.ok) router.refresh();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-8" aria-label="Site settings">
      <fieldset className="space-y-4 rounded-[12px] border border-line bg-white p-5">
        <legend className="px-1 font-display text-base font-semibold text-ink">Contact details</legend>
        <p className="text-sm text-slate">Shown in the footer, on the contact page and to search engines. Leave blank to use the default.</p>
        <div className="grid gap-4 md:grid-cols-3">
          <Field id="s-phone" label="Phone" error={errors.phone}>
            <Input id="s-phone" type="tel" placeholder={defaults.phone} value={v.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} />
          </Field>
          <Field id="s-email" label="Email" error={errors.email}>
            <Input id="s-email" type="email" placeholder={defaults.email} value={v.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} />
          </Field>
          <Field id="s-hours" label="Office hours" error={errors.hours}>
            <Input id="s-hours" placeholder={defaults.hours} value={v.hours} onChange={(e) => set("hours", e.target.value)} aria-invalid={!!errors.hours} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-[12px] border border-line bg-white p-5">
        <legend className="px-1 font-display text-base font-semibold text-ink">Announcement banner</legend>
        <p className="text-sm text-slate">A one-line notice at the top of every page, e.g. holiday closures or tax-deadline reminders.</p>
        <Field id="s-ann" label="Message" error={errors.announcement} help={`${v.announcement.length}/200`}>
          <Input id="s-ann" maxLength={200} value={v.announcement} onChange={(e) => set("announcement", e.target.value)} aria-invalid={!!errors.announcement} />
        </Field>
        <label className="flex min-h-11 items-center gap-2.5 text-sm">
          <input type="checkbox" className="size-4 accent-[var(--green)]" checked={v.announcementActive} onChange={(e) => set("announcementActive", e.target.checked)} />
          Show the banner on the site
        </label>
      </fieldset>

      <fieldset className="space-y-4 rounded-[12px] border border-line bg-white p-5">
        <legend className="px-1 font-display text-base font-semibold text-ink">Client portal</legend>
        <p className="text-sm text-slate">
          The sign-in page of your document portal (TaxDome, SmartVault, ShareFile…). When set, a “Client login” link appears in the site header.
        </p>
        <Field id="s-portal" label="Client login URL" error={errors.clientPortalUrl}>
          <Input id="s-portal" type="url" placeholder="https://" value={v.clientPortalUrl} onChange={(e) => set("clientPortalUrl", e.target.value)} aria-invalid={!!errors.clientPortalUrl} />
        </Field>
      </fieldset>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save settings"}
        </Button>
        {message && (
          <p role="status" className={message.ok ? "text-sm text-green" : "text-sm text-danger"}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
