import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { createElement } from "react";
import { headers } from "next/headers";
import { PasswordEmail } from "@/emails/admin-emails";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/**
 * Admin auth: email + password (owner/staff only). Sign-up is disabled: accounts are created by
 * the owner on the Team page (or by the seed), and each person sets their own password from an
 * emailed link. The same link flow handles "Forgot password".
 */
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      // Only active team members get a link; the response is the same either way.
      const u = await prisma.user.findUnique({
        where: { id: user.id },
        select: { active: true, name: true, accounts: { where: { providerId: "credential" }, select: { id: true } } },
      });
      if (!u?.active) return;
      const setup = u.accounts.length === 0; // no password yet → first-time setup wording
      await sendEmail({
        to: [user.email],
        subject: setup ? "Set your GAP Financial admin password" : "Reset your GAP Financial admin password",
        react: createElement(PasswordEmail, { name: u.name, url, setup }),
        tag: setup ? "admin-password-setup" : "admin-password-reset",
      });
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7 },
  // Applied in production (Better Auth disables rate limiting in development).
  rateLimit: {
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
      "/reset-password": { window: 300, max: 5 },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Deactivated team members can't start a session, even with the right password.
        before: async (session) => {
          const u = await prisma.user.findUnique({ where: { id: session.userId }, select: { active: true } });
          if (!u?.active) return false;
        },
      },
    },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
  },
  plugins: [nextCookies()],
});

export type AdminRole = "ADMIN" | "STAFF";
export type AdminSession = { userId: string; email: string; name: string; role: AdminRole };

/** Full session check (DB-backed) for server components and route handlers. */
export async function getAdminSession(reqHeaders?: Headers): Promise<AdminSession | null> {
  const session = await auth.api.getSession({ headers: reqHeaders ?? (await headers()) });
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, role: true, active: true },
  });
  if (!user || !user.active) return null;
  return { userId: user.id, email: user.email, name: user.name, role: user.role };
}

/** Email a "set your password" (new member) or "reset your password" link. Never reveals whether the email exists. */
export async function sendPasswordLink(email: string) {
  await auth.api.requestPasswordReset({ body: { email, redirectTo: "/admin/reset-password" } });
}
