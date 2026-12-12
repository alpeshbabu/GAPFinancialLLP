"use client";
import { Field } from "@/components/ui/field";
import { PasswordInput } from "./password-input";

export const PASSWORD_RULE = "At least 12 characters. A short phrase of unrelated words works well.";

export function passwordProblem(pw: string, confirm: string): string | null {
  if (pw.length < 12) return "Use at least 12 characters.";
  if (pw.length > 128) return "Use 128 characters or fewer.";
  if (pw !== confirm) return "The two passwords don't match.";
  return null;
}

export function NewPasswordFields({
  value,
  confirm,
  onChange,
  onConfirm,
  error,
}: {
  value: string;
  confirm: string;
  onChange: (v: string) => void;
  onConfirm: (v: string) => void;
  error?: string | null;
}) {
  return (
    <>
      <Field id="np-new" label="New password" required help={PASSWORD_RULE}>
        <PasswordInput id="np-new" autoComplete="new-password" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby="np-new-help" />
      </Field>
      <Field id="np-confirm" label="Confirm new password" required error={error ?? undefined}>
        <PasswordInput id="np-confirm" autoComplete="new-password" value={confirm} onChange={(e) => onConfirm(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "np-confirm-error" : undefined} />
      </Field>
    </>
  );
}
