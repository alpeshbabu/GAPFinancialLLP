"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { NewPasswordFields, passwordProblem } from "./new-password-fields";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(pw, confirm);
    if (problem) return setError(problem);
    setBusy(true);
    const { error: err } = await authClient.resetPassword({ newPassword: pw, token });
    setBusy(false);
    if (err) {
      if (/token/i.test(err.message ?? "") || err.status === 400) setExpired(true);
      else setError(err.message ?? "Couldn't save your password.");
      return;
    }
    router.push("/admin/sign-in?reset=1");
  };
  if (expired)
    return (
      <div className="mt-6 space-y-4" role="alert">
        <p className="rounded-lg bg-danger-tint p-4 text-sm text-danger">This link has expired or was already used.</p>
        <Link href="/admin/forgot-password" className="block text-center text-sm text-green hover:underline">
          Send a new link
        </Link>
      </div>
    );
  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-4">
      <NewPasswordFields value={pw} confirm={confirm} onChange={setPw} onConfirm={setConfirm} error={error} />
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Saving…" : "Save password"}
      </Button>
    </form>
  );
}
