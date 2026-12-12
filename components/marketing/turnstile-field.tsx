"use client";
import { Turnstile } from "@marsidev/react-turnstile";

/** Cloudflare Turnstile. Renders nothing when no site key is configured. Remount (change `key`) to reset. */
export function TurnstileField({ siteKey, onToken }: { siteKey: string; onToken: (t: string) => void }) {
  if (!siteKey || process.env.NEXT_PUBLIC_DISABLE_TURNSTILE === "1") return null;
  return (
    <Turnstile
      siteKey={siteKey}
      onSuccess={onToken}
      onExpire={() => onToken("")}
      onError={() => onToken("")}
      options={{ theme: "light", size: "flexible" }}
    />
  );
}
