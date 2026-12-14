import { OwnerOnlyNotice, PageHeader } from "@/components/admin/page-header";
import { TeamManager } from "@/components/admin/team-manager";
import { currentAdmin } from "@/lib/admin-session";
import { prisma } from "@/lib/db";
import { isOwner } from "@/lib/permissions";

export default async function TeamPage() {
  const admin = await currentAdmin();
  if (!isOwner(admin))
    return (
      <div>
        <PageHeader title="Team" />
        <OwnerOnlyNotice what="the team" />
      </div>
    );
  const users = await prisma.user.findMany({
    orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
    include: { _count: { select: { assignedClients: true } }, accounts: { where: { providerId: "credential" }, select: { id: true } }, sessions: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } },
  });
  return (
    <div className="space-y-6">
      <PageHeader title="Team" description="Who can sign in to this admin portal, and what they can do." />
      <TeamManager
        selfId={admin.userId}
        members={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          active: u.active,
          title: u.title,
          notifyBookings: u.notifyBookings,
          clients: u._count.assignedClients,
          hasPassword: u.accounts.length > 0,
          lastSeen: u.sessions[0]?.createdAt.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium" }) ?? null,
        }))}
      />
    </div>
  );
}
