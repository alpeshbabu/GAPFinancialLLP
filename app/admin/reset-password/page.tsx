import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { ResetPasswordForm } from "@/components/admin/reset-password-form";

export const metadata: Metadata = { title: "Choose a password | GAP Financial", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/admin/reset-password">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : null;
  return (
    <AuthCard title="Choose a password" intro="You'll use it with your email to sign in to the admin portal.">
      {token && sp.error === undefined ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="mt-6 space-y-4" role="alert">
          <p className="rounded-lg bg-danger-tint p-4 text-sm text-danger">This link has expired or was already used.</p>
          <Link href="/admin/forgot-password" className="block text-center text-sm text-green hover:underline">
            Send a new link
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
