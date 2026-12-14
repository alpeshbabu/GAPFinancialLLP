"use client";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, NativeSelect } from "@/components/ui/field";
import { sendJson } from "@/lib/admin-fetch";
import { ROLE_LABELS, type Role } from "@/lib/permissions";

type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  title: string | null;
  notifyBookings: boolean;
  clients: number;
  lastSeen: string | null;
  hasPassword: boolean;
};

export function TeamManager({ members, selfId }: { members: Member[]; selfId: string }) {
  const router = useRouter();
  const [rowError, setRowError] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  const sendLink = async (m: Member) => {
    setBusy(m.id);
    const res = await sendJson(`/api/admin/team/${m.id}/password-link`, "POST");
    setBusy(null);
    if (!res.ok) return setRowError({ id: m.id, text: res.message ?? "Couldn't send." });
    setRowError(null);
    setSent(m.id);
  };

  const update = async (m: Member, change: { role?: Role; active?: boolean; notifyBookings?: boolean }) => {
    setBusy(m.id);
    const res = await sendJson(`/api/admin/team/${m.id}`, "PATCH", change);
    setBusy(null);
    if (!res.ok) return setRowError({ id: m.id, text: res.message ?? "Couldn't update." });
    setRowError(null);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <AddMember />
      </div>
      <div className="overflow-x-auto rounded-[12px] border border-line bg-white">
        <table className="w-full min-w-[720px] text-left text-sm" data-testid="team-table">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-slate">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Member</th>
              <th scope="col" className="px-5 py-3 font-medium">Role</th>
              <th scope="col" className="px-5 py-3 font-medium">Booking requests</th>
              <th scope="col" className="px-5 py-3 font-medium">Assigned clients</th>
              <th scope="col" className="px-5 py-3 font-medium">Password</th>
              <th scope="col" className="px-5 py-3 font-medium">Last sign-in</th>
              <th scope="col" className="px-5 py-3 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {members.map((m) => (
              <tr key={m.id} className={m.active ? "" : "bg-sand/40 text-slate"} data-member={m.email}>
                <td className="px-5 py-3.5">
                  <p className="font-medium text-ink">
                    {m.name} {m.id === selfId && <span className="font-normal text-slate">(you)</span>}
                  </p>
                  <p className="text-slate">
                    {m.title ? `${m.title} · ` : ""}
                    {m.email}
                  </p>
                  {rowError?.id === m.id && (
                    <p role="alert" className="mt-1 text-sm font-medium text-danger">
                      {rowError.text}
                    </p>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  {m.active ? (
                    <>
                      <label htmlFor={`role-${m.id}`} className="sr-only">
                        Role for {m.name}
                      </label>
                      <NativeSelect
                        id={`role-${m.id}`}
                        className="min-h-9 w-32 py-1.5 text-sm"
                        value={m.role}
                        disabled={busy === m.id || m.id === selfId}
                        onChange={(e) => update(m, { role: e.target.value as Role })}
                      >
                        <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
                        <option value="STAFF">{ROLE_LABELS.STAFF}</option>
                      </NativeSelect>
                    </>
                  ) : (
                    <Badge tone="gray">Deactivated</Badge>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="size-4 accent-green"
                      checked={m.notifyBookings}
                      disabled={!m.active || busy === m.id}
                      onChange={(e) => update(m, { notifyBookings: e.target.checked })}
                      aria-label={`Send booking requests to ${m.name}`}
                    />
                    <span className="text-slate">{m.notifyBookings ? "Notified" : "Not notified"}</span>
                  </label>
                </td>
                <td className="px-5 py-3.5">{m.clients}</td>
                <td className="px-5 py-3.5">
                  {m.hasPassword ? <Badge tone="green">Set</Badge> : <Badge tone="warning">Not set yet</Badge>}
                  {sent === m.id && (
                    <p role="status" className="mt-1 text-xs text-green">
                      Link sent
                    </p>
                  )}
                </td>
                <td className="px-5 py-3.5">{m.lastSeen ?? "Never"}</td>
                <td className="space-x-1 whitespace-nowrap px-5 py-3.5 text-right">
                  {m.active && m.id !== selfId && (
                    <Button size="sm" variant="ghost" disabled={busy === m.id} onClick={() => sendLink(m)}>
                      {m.hasPassword ? "Send reset link" : "Resend setup link"}
                    </Button>
                  )}
                  {m.id !== selfId && (
                    <Button size="sm" variant={m.active ? "ghost" : "outline"} disabled={busy === m.id} onClick={() => update(m, { active: !m.active })}>
                      {m.active ? "Deactivate" : "Reactivate"}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate">
        <strong className="text-ink">Owner:</strong> everything, including team, site settings and hours. <strong className="text-ink">Staff:</strong> bookings, inquiries,
        their assigned clients and article drafts. <strong className="text-ink">Booking requests:</strong> everyone marked “Notified” gets each new consultation request with
        their own Confirm / Decline link; whoever confirms first takes the consultation and receives the calendar invitation. Deactivating someone signs them out
        immediately. New members get an email to set their own password; you never see it.
      </p>
    </div>
  );
}

function AddMember() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ name: "", email: "", role: "STAFF" as Role, title: "", notifyBookings: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await sendJson("/api/admin/team", "POST", v);
    setBusy(false);
    if (!res.ok) {
      setErrors(res.fields);
      setMessage(res.message ?? "Couldn't add.");
      return;
    }
    setV({ name: "", email: "", role: "STAFF", title: "", notifyBookings: true });
    setErrors({});
    setMessage(null);
    setOpen(false);
    router.refresh();
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="size-4" aria-hidden />
          Add team member
        </Button>
      </DialogTrigger>
      <DialogContent title="Add team member" description="They'll get an email with a link to set their own password (valid for 1 hour).">
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field id="t-name" label="Name" required error={errors.name}>
            <Input id="t-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} aria-invalid={!!errors.name} />
          </Field>
          <Field id="t-email" label="Work email" required error={errors.email}>
            <Input id="t-email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} aria-invalid={!!errors.email} />
          </Field>
          <Field id="t-title" label="Title" help="Shown to clients once they're assigned, e.g. CPA, Office Manager, Accountant" error={errors.title}>
            <Input id="t-title" value={v.title} maxLength={40} onChange={(e) => setV({ ...v, title: e.target.value })} aria-invalid={!!errors.title} />
          </Field>
          <Field id="t-role" label="Role" required>
            <NativeSelect id="t-role" value={v.role} onChange={(e) => setV({ ...v, role: e.target.value as Role })}>
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Owner</option>
            </NativeSelect>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-green" checked={v.notifyBookings} onChange={(e) => setV({ ...v, notifyBookings: e.target.checked })} />
            Send them every new consultation request to confirm or decline
          </label>
          {message && (
            <p role="alert" className="text-sm font-medium text-danger">
              {message}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Adding…" : "Add and send password link"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
