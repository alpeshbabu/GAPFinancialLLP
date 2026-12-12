import { AvailabilityEditor } from "@/components/admin/availability-editor";
import { OwnerOnlyNotice } from "@/components/admin/page-header";
import { currentAdmin } from "@/lib/admin-session";
import { isOwner } from "@/lib/permissions";
import { getSettings } from "@/lib/booking/service";
import { prisma } from "@/lib/db";

export default async function AdminAvailabilityPage() {
  if (!isOwner(await currentAdmin()))
    return (
      <div>
        <h1 className="text-3xl">Hours &amp; holidays</h1>
        <OwnerOnlyNotice what="working hours, holidays and booking rules" />
      </div>
    );
  const [rules, settings, blackouts] = await Promise.all([
    prisma.availabilityRule.findMany({ orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] }),
    getSettings(),
    prisma.blackoutPeriod.findMany({ where: { endsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" } }),
  ]);
  return (
    <div>
      <h1 className="text-3xl">Hours &amp; holidays</h1>
      <p className="mt-1 text-sm text-slate">All times are in {settings.timezone.replace(/_/g, " ")}. Slots are always 60 minutes, starting on the hour. Add holidays and time off under “Holidays &amp; time off”.</p>
      <AvailabilityEditor
        initialRules={rules.map(({ weekday, startMinute, endMinute, active }) => ({ weekday, startMinute, endMinute, active }))}
        initialSettings={{
          timezone: settings.timezone,
          slotMinutes: 60,
          minNoticeHours: settings.minNoticeHours,
          horizonDays: settings.horizonDays,
          maxActivePerEmail: settings.maxActivePerEmail,
          cancelCutoffHours: settings.cancelCutoffHours,
          meetingUrl: settings.meetingUrl ?? "",
        }}
        initialBlackouts={blackouts.map((b) => ({ id: b.id, startsAt: b.startsAt.toISOString(), endsAt: b.endsAt.toISOString(), label: b.label ?? "" }))}
      />
    </div>
  );
}
