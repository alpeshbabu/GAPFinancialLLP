"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";

export const RESET_SENT = "If that email belongs to a team member, we've sent a link to choose a new password. It expires in 1 hour.";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [invalid, setInvalid] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setInvalid(true);
    setInvalid(false);
    setState("busy");
    await authClient.requestPasswordReset({ email: email.trim().toLowerCase(), redirectTo: "/admin/reset-password" }).catch(() => null);
    setState("sent");
  };
  if (state === "sent")
    return (
      <div className="mt-6 space-y-4">
        <p role="status" className="rounded-lg bg-green-tint p-4 text-[15px] text-green" data-testid="reset-status">
          {RESET_SENT}
        </p>
        <Link href="/admin/sign-in" className="block text-center text-sm text-green hover:underline">
          Back to sign-in
        </Link>
      </div>
    );
  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-4">
      <Field id="fp-email" label="Email" required error={invalid ? "Please enter a valid email address." : undefined}>
        <Input id="fp-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={invalid} />
      </Field>
      <Button type="submit" className="w-full" disabled={state === "busy"}>
        Email me a reset link
      </Button>
      <Link href="/admin/sign-in" className="block text-center text-sm text-green hover:underline">
        Back to sign-in
      </Link>
    </form>
  );
}
