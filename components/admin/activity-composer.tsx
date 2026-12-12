"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { NativeSelect, Textarea } from "@/components/ui/field";
import { sendJson } from "@/lib/admin-fetch";
import { ACTIVITY_TYPE_LABELS, ACTIVITY_TYPES } from "@/lib/validation/portal";

export function ActivityComposer({ clientId }: { clientId: string }) {
  const router = useRouter();
  const [type, setType] = useState<(typeof ACTIVITY_TYPES)[number]>("NOTE");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return setError("Write something first.");
    setBusy(true);
    const res = await sendJson(`/api/admin/clients/${clientId}/activities`, "POST", { type, body });
    setBusy(false);
    if (!res.ok) return setError(res.fields.body ?? res.message ?? "Couldn't save.");
    setBody("");
    setError(null);
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-3" aria-label="Log activity">
      <div className="flex flex-wrap gap-3">
        <label htmlFor="act-type" className="sr-only">
          Activity type
        </label>
        <NativeSelect id="act-type" value={type} onChange={(e) => setType(e.target.value as typeof type)} className="w-40">
          {ACTIVITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {ACTIVITY_TYPE_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </div>
      <label htmlFor="act-body" className="sr-only">
        Details
      </label>
      <Textarea
        id="act-body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="What happened? e.g. “Call: walked through Q3 close timeline; sending engagement letter Friday.”"
        maxLength={4000}
        aria-invalid={!!error}
        aria-describedby="act-help"
      />
      <p id="act-help" className="text-xs text-slate">
        Internal only. The client never sees this. Don&apos;t record SSNs, tax IDs or account numbers here.
      </p>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="sm" disabled={busy}>
        {busy ? "Saving…" : "Add to timeline"}
      </Button>
    </form>
  );
}
