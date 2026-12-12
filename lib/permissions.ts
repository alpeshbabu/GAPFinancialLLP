/** Role rules for the admin portal. Pure: safe to unit-test and to import from client components. */
export type Role = "ADMIN" | "STAFF";
type Who = { userId: string; role: Role };

export const ROLE_LABELS: Record<Role, string> = { ADMIN: "Owner", STAFF: "Staff" };

export function isOwner(who: { role: Role }): boolean {
  return who.role === "ADMIN";
}

/** Owners see every client; staff see only clients assigned to them. */
export function canAccessClient(who: Who, client: { assignedToId: string | null }): boolean {
  return isOwner(who) || client.assignedToId === who.userId;
}

/** Prisma `where` fragment that limits a client query to what `who` may see. */
export function clientScope(who: Who): { assignedToId?: string } {
  return isOwner(who) ? {} : { assignedToId: who.userId };
}

/** Staff write drafts; only the owner (the licensed principal) publishes (CLAUDE.md §3.6). */
export function canPublishInsight(who: { role: Role }): boolean {
  return isOwner(who);
}

/**
 * Guards for team changes: the firm must always keep at least one active owner,
 * and nobody can lock themselves out.
 */
export function teamChangeError(
  actor: Who,
  target: { id: string; role: Role; active: boolean },
  change: { role?: Role; active?: boolean },
  activeOwnerCount: number,
): string | null {
  if (!isOwner(actor)) return "Only the firm owner can manage the team.";
  const self = actor.userId === target.id;
  if (self && change.active === false) return "You can't deactivate your own account.";
  if (self && change.role === "STAFF") return "You can't remove your own owner access.";
  const losesOwner = target.role === "ADMIN" && target.active && (change.role === "STAFF" || change.active === false);
  if (losesOwner && activeOwnerCount <= 1) return "The firm needs at least one active owner.";
  return null;
}
