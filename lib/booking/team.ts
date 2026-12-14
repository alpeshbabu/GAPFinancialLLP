import "server-only";
import { prisma } from "@/lib/db";

/** A team member who takes part in the booking approval flow. */
export type TeamMember = { id: string; name: string; email: string; title: string | null };

const select = { id: true, name: true, email: true, title: true } as const;

/** Active team members who receive new consultation requests (each with a personal review link). */
export async function bookingRecipients(): Promise<TeamMember[]> {
  return prisma.user.findMany({ where: { active: true, notifyBookings: true }, select, orderBy: { name: "asc" } });
}

/** Active team members a request can be assigned to (admin console pickers). */
export async function assignableMembers(): Promise<TeamMember[]> {
  return prisma.user.findMany({ where: { active: true }, select, orderBy: { name: "asc" } });
}

export async function findActiveMember(id: string): Promise<TeamMember | null> {
  return prisma.user.findFirst({ where: { id, active: true }, select });
}

/** "Gayatri Patel, CPA" — how a team member is introduced to the client. */
export function memberLabel(m: Pick<TeamMember, "name" | "title">): string {
  return m.title ? `${m.name}, ${m.title}` : m.name;
}
