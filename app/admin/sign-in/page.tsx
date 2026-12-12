import type { Metadata } from "next";
import { AuthCard } from "@/components/admin/auth-card";
import { SignInForm } from "@/components/admin/sign-in-form";

export const metadata: Metadata = { title: "Admin sign-in | GAP Financial", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: PageProps<"/admin/sign-in">) {
  const sp = await searchParams;
  return (
    <AuthCard title="Admin sign-in" intro="For GAP Financial staff. Clients sign in through the client portal.">
      {sp.reset === "1" && (
        <p role="status" className="mt-4 rounded-lg bg-green-tint p-3 text-sm text-green">
          Password saved. Sign in with your new password.
        </p>
      )}
      <SignInForm next={typeof sp.next === "string" ? sp.next : undefined} />
    </AuthCard>
  );
}
