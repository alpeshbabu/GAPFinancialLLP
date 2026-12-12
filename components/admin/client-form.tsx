"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { services as serviceList } from "@/content/site";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect } from "@/components/ui/field";
import { sendJson } from "@/lib/admin-fetch";
import { ENTITY_TYPE_LABELS, ENTITY_TYPES, type ServiceSlugEnum } from "@/lib/validation/common";
import { CLIENT_STATUSES, CLIENT_STATUS_LABELS } from "@/lib/validation/portal";

export type ClientFormValues = {
  name: string;
  email: string;
  phone: string;
  company: string;
  entityType: string;
  services: ServiceSlugEnum[];
  status: (typeof CLIENT_STATUSES)[number];
  portalUrl: string;
  assignedToId: string;
};

export const emptyClient: ClientFormValues = {
  name: "",
  email: "",
  phone: "",
  company: "",
  entityType: "",
  services: [],
  status: "PROSPECT",
  portalUrl: "",
  assignedToId: "",
};

export function ClientForm({
  clientId,
  initial = emptyClient,
  team,
  owner,
  onDone,
}: {
  clientId?: string;
  initial?: ClientFormValues;
  team: { id: string; name: string }[];
  owner: boolean;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ClientFormValues>(k: K, val: ClientFormValues[K]) => setV((s) => ({ ...s, [k]: val }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const payload = {
      ...v,
      entityType: v.entityType || null,
      ...(owner ? { assignedToId: v.assignedToId || null } : { assignedToId: undefined }),
    };
    const res = await sendJson(clientId ? `/api/admin/clients/${clientId}` : "/api/admin/clients", clientId ? "PATCH" : "POST", payload);
    setBusy(false);
    if (res.status === 409 && res.data.id && !clientId) {
      router.push(`/admin/clients/${res.data.id}`);
      return;
    }
    if (!res.ok) {
      setErrors(res.fields);
      setMessage(res.message ?? "Couldn't save. Try again.");
      return;
    }
    setErrors({});
    onDone?.();
    if (clientId) {
      setMessage("Saved.");
      router.refresh();
    } else router.push(`/admin/clients/${res.data.id}`);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label={clientId ? "Edit client" : "New client"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="c-name" label="Name" required error={errors.name}>
          <Input id="c-name" value={v.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} autoComplete="off" />
        </Field>
        <Field id="c-email" label="Email" required error={errors.email}>
          <Input id="c-email" type="email" value={v.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} autoComplete="off" />
        </Field>
        <Field id="c-phone" label="Phone" error={errors.phone}>
          <Input id="c-phone" type="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} />
        </Field>
        <Field id="c-company" label="Company" error={errors.company}>
          <Input id="c-company" value={v.company} onChange={(e) => set("company", e.target.value)} />
        </Field>
        <Field id="c-entity" label="Entity type" error={errors.entityType}>
          <NativeSelect id="c-entity" value={v.entityType} onChange={(e) => set("entityType", e.target.value)}>
            <option value="">Not set</option>
            {ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {ENTITY_TYPE_LABELS[t]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="c-status" label="Status" required error={errors.status}>
          <NativeSelect id="c-status" value={v.status} onChange={(e) => set("status", e.target.value as ClientFormValues["status"])}>
            {CLIENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {CLIENT_STATUS_LABELS[s]}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-ink">
          Services <span className="font-normal text-slate">(optional)</span>
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {serviceList.map((s) => (
            <label key={s.enum} className="flex min-h-11 items-center gap-2.5 rounded-lg border border-line px-3 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-[var(--green)]"
                checked={v.services.includes(s.enum)}
                onChange={(e) => set("services", e.target.checked ? [...v.services, s.enum] : v.services.filter((x) => x !== s.enum))}
              />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Field id="c-portal" label="Client portal link" error={errors.portalUrl} help="This client's page in your document portal (TaxDome, SmartVault, ShareFile…).">
        <Input id="c-portal" type="url" placeholder="https://" value={v.portalUrl} onChange={(e) => set("portalUrl", e.target.value)} aria-invalid={!!errors.portalUrl} />
      </Field>
      {owner && (
        <Field id="c-assignee" label="Assigned to" error={errors.assignedToId} help="Staff only see clients assigned to them.">
          <NativeSelect id="c-assignee" value={v.assignedToId} onChange={(e) => set("assignedToId", e.target.value)}>
            <option value="">Unassigned (owner only)</option>
            {team.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : clientId ? "Save changes" : "Create client"}
        </Button>
        {message && (
          <p role="status" className={Object.keys(errors).length || message !== "Saved." ? "text-sm text-danger" : "text-sm text-green"}>
            {message}
          </p>
        )}
      </div>
    </form>
  );
}
