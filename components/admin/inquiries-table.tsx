"use client";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { serviceLabel } from "@/content/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ServiceSlugEnum } from "@/lib/validation/common";
import { ClientLinkButton } from "./client-link-button";

type Row = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  serviceInterest: ServiceSlugEnum;
  message: string;
  status: "NEW" | "RESPONDED" | "ARCHIVED";
  emailStatus: "PENDING" | "SENT" | "FAILED";
  createdAt: string;
};

export function InquiriesTable({ inquiries, clientIds = {} }: { inquiries: Row[]; clientIds?: Record<string, string> }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const setStatus = async (id: string, status: Row["status"]) => {
    setBusy(id);
    await fetch(`/api/admin/inquiries/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    setBusy(null);
    router.refresh();
  };

  if (inquiries.length === 0) return <p className="mt-6 rounded-[12px] bg-white p-10 text-center text-slate">No inquiries yet.</p>;

  return (
    <ul className="mt-6 space-y-3" data-testid="inquiries-list">
      {inquiries.map((i) => (
        <li key={i.id} className="rounded-[12px] border border-line bg-white p-5" data-inquiry-id={i.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-ink">{i.name}</p>
                {i.status === "NEW" && <Badge tone="green">New</Badge>}
                {i.status === "RESPONDED" && <Badge tone="neutral">Responded</Badge>}
                {i.status === "ARCHIVED" && <Badge tone="gray">Archived</Badge>}
                {i.emailStatus === "FAILED" && (
                  <span title="Notification email failed">
                    <AlertTriangle className="size-4 text-warning" aria-hidden />
                    <span className="sr-only">Notification email failed</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate">
                <a href={`mailto:${i.email}`} className="text-green underline">
                  {i.email}
                </a>
                {i.phone && ` · ${i.phone}`}
                {i.company && ` · ${i.company}`}
              </p>
              <p className="mt-1 text-sm text-slate">
                {serviceLabel(i.serviceInterest)} · Received{" "}
                <time dateTime={i.createdAt}>{new Date(i.createdAt).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short" })} PT</time>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ClientLinkButton clientId={clientIds[i.email]} source={{ fromInquiryId: i.id }} />
              {i.status !== "RESPONDED" && (
                <Button size="sm" variant="outline" disabled={busy === i.id} onClick={() => setStatus(i.id, "RESPONDED")}>
                  Mark responded
                </Button>
              )}
              {i.status !== "ARCHIVED" && (
                <Button size="sm" variant="ghost" disabled={busy === i.id} onClick={() => setStatus(i.id, "ARCHIVED")}>
                  Archive
                </Button>
              )}
            </div>
          </div>
          <button type="button" className="mt-3 text-sm font-medium text-green" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>
            {open === i.id ? "Hide message" : "Show message"}
          </button>
          {open === i.id && <p className="mt-2 whitespace-pre-wrap rounded-lg bg-sand p-4 text-[15px] text-ink">{i.message}</p>}
        </li>
      ))}
    </ul>
  );
}
