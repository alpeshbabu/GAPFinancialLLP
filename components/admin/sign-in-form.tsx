"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { PasswordInput } from "./password-input";

export const SIGN_IN_FAILED = "Email or password is incorrect.";

export function SignInForm({ next }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email) || !password) return setError("Enter your email and password.");
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.signIn.email({ email: email.trim().toLowerCase(), password });
    if (err) {
      setBusy(false);
      // One message for wrong email, wrong password, no password yet or deactivated (no account enumeration).
      setError(err.status === 429 ? "Too many attempts. Wait a minute and try again." : SIGN_IN_FAILED);
      return;
    }
    router.push(next && next.startsWith("/admin") ? next : "/admin");
    router.refresh();
  };

  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-4" aria-label="Sign in">
      <Field id="admin-email" label="Email" required>
        <Input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field id="admin-password" label="Password" required>
        <PasswordInput id="admin-password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger" data-testid="sign-in-error">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={busy}>
        {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Sign in
      </Button>
      <p className="text-center text-sm">
        <Link href="/admin/forgot-password" className="text-green underline-offset-4 hover:underline">
          Forgot your password?
        </Link>
      </p>
    </form>
  );
}
