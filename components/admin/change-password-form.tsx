"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { NewPasswordFields, passwordProblem } from "./new-password-fields";
import { PasswordInput } from "./password-input";

export function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [currentError, setCurrentError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setDone(false);
    setCurrentError(current ? null : "Enter your current password.");
    const problem = passwordProblem(pw, confirm);
    setError(problem);
    if (!current || problem) return;
    setBusy(true);
    const { error: err } = await authClient.changePassword({ currentPassword: current, newPassword: pw, revokeOtherSessions: true });
    setBusy(false);
    if (err) return setCurrentError(/password/i.test(err.message ?? "") ? "Current password is incorrect." : (err.message ?? "Couldn't change it."));
    setCurrent("");
    setPw("");
    setConfirm("");
    setDone(true);
  };
  return (
    <form onSubmit={submit} noValidate className="max-w-md space-y-4" aria-label="Change password">
      <Field id="cp-current" label="Current password" required error={currentError ?? undefined}>
        <PasswordInput id="cp-current" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} aria-invalid={!!currentError} />
      </Field>
      <NewPasswordFields value={pw} confirm={confirm} onChange={setPw} onConfirm={setConfirm} error={error} />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Change password"}
        </Button>
        {done && (
          <p role="status" className="text-sm text-green">
            Password changed. Other devices were signed out.
          </p>
        )}
      </div>
    </form>
  );
}
