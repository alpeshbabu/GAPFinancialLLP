"use client";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { serviceLabel } from "@/content/site";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { formatDateShort, formatTime, minutesToHHMM } from "@/lib/format";
import type { ServiceSlugEnum } from "@/lib/validation/common";

type Rule = { weekday: number; startMinute: number; endMinute: number; active: boolean };
type Settings = {
  timezone: string;
  slotMinutes: 60;
  minNoticeHours: number;
  horizonDays: number;
  maxActivePerEmail: number;
  cancelCutoffHours: number;
  meetingUrl: string;
};
type Blackout = { id: string; startsAt: string; endsAt: string; label: string };
type Affected = { id: string; name: string; slotStart: string; serviceInterest: ServiceSlugEnum };

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIMES = Array.from({ length: 49 }, (_, i) => i * 30); // 00:00 … 24:00, 30-min steps

function nextDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/** Wall-clock date+time in the firm zone → ISO with that zone's offset, computed in the browser. */
function zonedIso(date: string, time: string, timeZone: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  // Iterate: guess UTC, measure the zone offset at that instant, correct.
  let t = Date.UTC(y, m - 1, d, hh, mm);
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
        .formatToParts(new Date(t))
        .map((p) => [p.type, p.value]),
    );
    const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
    t += Date.UTC(y, m - 1, d, hh, mm) - asUtc;
  }
  return new Date(t).toISOString();
}

export function AvailabilityEditor({
  initialRules,
  initialSettings,
  initialBlackouts,
}: {
  initialRules: Rule[];
  initialSettings: Settings;
  initialBlackouts: Blackout[];
}) {
  const router = useRouter();
  const [rules, setRules] = useState(initialRules);
  const [settings, setSettings] = useState(initialSettings);
  const [saved, setSaved] = useState(JSON.stringify({ initialRules, initialSettings }));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<string | null>(null);
  const [affected, setAffected] = useState<Affected[] | null>(null);
  const tz = settings.timezone;

  const dirty = JSON.stringify({ initialRules: rules, initialSettings: settings }) !== saved;

  const localErrors = useMemo(() => {
    const e: Record<string, string> = {};
    rules.forEach((r, i) => {
      if (r.endMinute <= r.startMinute) e[`rules.${i}.endMinute`] = "End time must be after start time";
    });
    for (let d = 0; d < 7; d++) {
      const ws = rules.map((r, i) => ({ ...r, i })).filter((r) => r.weekday === d).sort((a, b) => a.startMinute - b.startMinute);
      for (let k = 1; k < ws.length; k++) if (ws[k].startMinute < ws[k - 1].endMinute) e[`rules.${ws[k].i}.startMinute`] = "Windows on the same day must not overlap";
    }
    return e;
  }, [rules]);

  const update = (i: number, patch: Partial<Rule>) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const save = async () => {
    setStatus(null);
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      setStatus("Please fix the highlighted times. Nothing was saved.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/admin/availability", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rules, settings: { ...settings, meetingUrl: settings.meetingUrl || null } }),
    });
    setSaving(false);
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      setErrors(body?.error?.fields ?? {});
      setStatus(body?.error?.message ?? "Save failed. Nothing was saved.");
      return;
    }
    setErrors({});
    setSaved(JSON.stringify({ initialRules: rules, initialSettings: settings }));
    setStatus("Availability saved.");
    if (body.affectedBookings?.length) setAffected(body.affectedBookings);
    router.refresh();
  };

  return (
    <div className="space-y-8 pb-28">
      <p role="status" aria-live="polite" className={status ? "mt-4 rounded-lg bg-white p-3 text-sm" : "sr-only"} data-testid="availability-status">
        {status}
      </p>

      {/* 1. Weekly hours */}
      <section aria-labelledby="weekly-h" className="mt-6 rounded-[12px] border border-line bg-white p-6">
        <h2 id="weekly-h" className="text-xl">
          Weekly hours
        </h2>
        <div className="mt-4 divide-y divide-line">
          {DAYS.map((day, wd) => {
            const idxs = rules.map((r, i) => (r.weekday === wd ? i : -1)).filter((i) => i >= 0);
            const on = idxs.some((i) => rules[i].active);
            return (
              <div key={day} className="grid gap-3 py-4 md:grid-cols-[160px_1fr]" data-weekday={wd}>
                <label className="flex items-center gap-3 font-medium">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-checked={on}
                    checked={on}
                    className="size-4 accent-[var(--green)]"
                    onChange={(e) => {
                      if (idxs.length === 0 && e.target.checked) setRules((rs) => [...rs, { weekday: wd, startMinute: 540, endMinute: 1020, active: true }]);
                      else setRules((rs) => rs.map((r) => (r.weekday === wd ? { ...r, active: e.target.checked } : r)));
                    }}
                  />
                  {day}
                </label>
                <div className="space-y-2">
                  {!on && <p className="text-sm text-slate">Unavailable</p>}
                  {on &&
                    idxs.map((i) => {
                      const r = rules[i];
                      const err = errors[`rules.${i}.endMinute`] ?? errors[`rules.${i}.startMinute`];
                      return (
                        <div key={i}>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="sr-only" htmlFor={`s-${i}`}>
                              {day} window start
                            </label>
                            <select id={`s-${i}`} value={r.startMinute} onChange={(e) => update(i, { startMinute: +e.target.value })} className="min-h-10 rounded-md border border-line px-2" aria-invalid={!!err}>
                              {TIMES.slice(0, 48).map((m) => (
                                <option key={m} value={m}>
                                  {minutesToHHMM(m)}
                                </option>
                              ))}
                            </select>
                            <span aria-hidden>–</span>
                            <label className="sr-only" htmlFor={`e-${i}`}>
                              {day} window end
                            </label>
                            <select id={`e-${i}`} value={r.endMinute} onChange={(e) => update(i, { endMinute: +e.target.value })} className="min-h-10 rounded-md border border-line px-2" aria-invalid={!!err} aria-describedby={err ? `err-${i}` : undefined}>
                              {TIMES.slice(1).map((m) => (
                                <option key={m} value={m}>
                                  {minutesToHHMM(m)}
                                </option>
                              ))}
                            </select>
                            <button type="button" onClick={() => setRules((rs) => rs.filter((_, j) => j !== i))} className="inline-flex size-10 items-center justify-center rounded-md text-slate hover:bg-sand" aria-label={`Remove ${day} window ${minutesToHHMM(r.startMinute)}–${minutesToHHMM(r.endMinute)}`}>
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          </div>
                          {err && (
                            <p id={`err-${i}`} className="mt-1 text-sm text-danger" role="alert">
                              {err}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  {on && (
                    <button
                      type="button"
                      onClick={() => {
                        const last = Math.max(...idxs.map((i) => rules[i].endMinute), 540);
                        setRules((rs) => [...rs, { weekday: wd, startMinute: Math.min(last + 60, 1380), endMinute: Math.min(last + 120, 1440), active: true }]);
                      }}
                      className="inline-flex items-center gap-1 text-sm font-medium text-green"
                    >
                      <Plus className="size-4" aria-hidden /> Add window<span className="sr-only"> for {day}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Booking rules */}
      <section aria-labelledby="rules-h" className="rounded-[12px] border border-line bg-white p-6">
        <h2 id="rules-h" className="text-xl">
          Booking rules
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ["minNoticeHours", "Minimum notice (hours)", 0, 168],
              ["horizonDays", "Booking horizon (days)", 1, 180],
              ["maxActivePerEmail", "Max active bookings per email", 1, 10],
              ["cancelCutoffHours", "Client change cutoff (hours)", 0, 72],
            ] as const
          ).map(([key, label, min, max]) => (
            <div key={key} className="space-y-1.5">
              <label htmlFor={key} className="block text-sm font-medium">
                {label}
              </label>
              <Input id={key} type="number" min={min} max={max} value={settings[key]} onChange={(e) => setSettings((s) => ({ ...s, [key]: Number(e.target.value) }))} aria-invalid={!!errors[`settings.${key}`]} />
              {errors[`settings.${key}`] && <p className="text-sm text-danger">{errors[`settings.${key}`]}</p>}
            </div>
          ))}
        </div>
        <div className="mt-5 max-w-xl space-y-1.5">
          <label htmlFor="meetingUrl" className="block text-sm font-medium">
            Meeting URL <span className="font-normal text-slate">(optional; falls back to MEETING_URL)</span>
          </label>
          <Input id="meetingUrl" type="url" value={settings.meetingUrl} onChange={(e) => setSettings((s) => ({ ...s, meetingUrl: e.target.value }))} aria-invalid={!!errors["settings.meetingUrl"]} />
          {errors["settings.meetingUrl"] && <p className="text-sm text-danger">{errors["settings.meetingUrl"]}</p>}
        </div>
      </section>

      {/* 3. Blackouts */}
      <Blackouts initial={initialBlackouts} timeZone={tz} onAffected={setAffected} />

      {/* Sticky save bar on unsaved changes */}
      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 p-4 backdrop-blur lg:left-[240px]">
          <div className="flex items-center justify-end gap-3">
            <span className="text-sm text-slate">You have unsaved changes</span>
            <Button
              variant="ghost"
              onClick={() => {
                const s = JSON.parse(saved) as { initialRules: Rule[]; initialSettings: Settings };
                setRules(s.initialRules);
                setSettings(s.initialSettings);
                setErrors({});
              }}
            >
              Discard
            </Button>
            <Button onClick={save} disabled={saving} data-testid="save-availability">
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Save changes
            </Button>
          </div>
        </div>
      )}

      <Dialog open={!!affected} onOpenChange={(o) => !o && setAffected(null)}>
        {affected && (
          <DialogContent title="Existing bookings are affected" description="These confirmed bookings fall outside your new availability or inside a blackout. They have NOT been cancelled.">
            <ul className="space-y-2 text-sm" data-testid="affected-bookings">
              {affected.map((b) => (
                <li key={b.id} className="flex items-start gap-2 rounded-md bg-warning-tint p-3">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  <span>
                    <strong>{b.name}</strong> — {formatDateShort(new Date(b.slotStart), tz)} {formatTime(new Date(b.slotStart), tz)} · {serviceLabel(b.serviceInterest)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="ghost">Close</Button>
              </DialogClose>
              <Button onClick={() => router.push("/admin/bookings")}>Review bookings</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function Blackouts({ initial, timeZone, onAffected }: { initial: Blackout[]; timeZone: string; onAffected: (a: Affected[]) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ startDate: "", endDate: "", allDay: true, startTime: "09:00", endTime: "17:00", label: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async () => {
    setErr(null);
    if (!form.startDate || !form.endDate) return setErr("Choose a start and end date.");
    const startsAt = zonedIso(form.startDate, form.allDay ? "00:00" : form.startTime, timeZone);
    // All-day: through the end of the end date (exclusive next midnight).
    const endsAt = form.allDay ? zonedIso(nextDay(form.endDate), "00:00", timeZone) : zonedIso(form.endDate, form.endTime, timeZone);
    if (Date.parse(endsAt) <= Date.parse(startsAt)) return setErr("End must be after start.");
    setBusy(true);
    const res = await fetch("/api/admin/blackouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startsAt, endsAt, label: form.label || undefined }),
    });
    setBusy(false);
    const body = await res.json().catch(() => null);
    if (!res.ok) return setErr(body?.error?.message ?? "Could not add blackout.");
    setOpen(false);
    setForm({ startDate: "", endDate: "", allDay: true, startTime: "09:00", endTime: "17:00", label: "" });
    if (body.affectedBookings?.length) onAffected(body.affectedBookings);
    router.refresh();
  };

  const remove = async (id: string) => {
    await fetch(`/api/admin/blackouts/${id}`, { method: "DELETE" });
    router.refresh();
  };

  const fmt = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone, dateStyle: "medium", timeStyle: "short" });

  return (
    <section aria-labelledby="blackouts-h" className="rounded-[12px] border border-line bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="blackouts-h" className="text-xl">
          Holidays &amp; time off (blackouts)
        </h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4" aria-hidden /> Add blackout
            </Button>
          </DialogTrigger>
          <DialogContent title="Add blackout" description={`No slots will be offered in this range (${timeZone.replace(/_/g, " ")}).`}>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="bo-start" className="block text-sm font-medium">
                    Start date
                  </label>
                  <Input id="bo-start" type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value, endDate: f.endDate || e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bo-end" className="block text-sm font-medium">
                    End date
                  </label>
                  <Input id="bo-end" type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.allDay} onChange={(e) => setForm((f) => ({ ...f, allDay: e.target.checked }))} className="size-4 accent-[var(--green)]" />
                All day
              </label>
              {!form.allDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="bo-st" className="block text-sm font-medium">
                      Start time
                    </label>
                    <Input id="bo-st" type="time" step={1800} value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="bo-et" className="block text-sm font-medium">
                      End time
                    </label>
                    <Input id="bo-et" type="time" step={1800} value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} />
                  </div>
                </div>
              )}
              <div className="space-y-1.5">
                <label htmlFor="bo-label" className="block text-sm font-medium">
                  Label <span className="font-normal text-slate">(optional)</span>
                </label>
                <Input id="bo-label" maxLength={80} placeholder="Vacation, Tax deadline…" value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} />
              </div>
              {err && (
                <p role="alert" className="text-sm text-danger">
                  {err}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </DialogClose>
                <Button onClick={add} disabled={busy}>
                  {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  Save blackout
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {initial.length === 0 ? (
        <p className="mt-4 text-sm text-slate">No upcoming blackouts.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line" data-testid="blackout-list">
          {initial.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span>
                <strong>{b.label || "Blackout"}</strong> · {fmt(b.startsAt)} → {fmt(b.endsAt)}
              </span>
              <button type="button" onClick={() => remove(b.id)} className="inline-flex items-center gap-1 text-danger hover:underline" aria-label={`Delete blackout ${b.label || ""} starting ${fmt(b.startsAt)}`}>
                <Trash2 className="size-4" aria-hidden /> Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
