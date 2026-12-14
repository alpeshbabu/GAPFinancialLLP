"use client";
import { useCallback, useEffect, useRef } from "react";

type Scope = "booking" | "inquiry";

/**
 * Fetches a signed form-timing token when the form mounts (see lib/form-token.ts). `get()` resolves
 * to the current token, waiting for an in-flight fetch; `refresh()` fetches a new one after a failed
 * spam check. The server rejects tokens younger than 3 s or older than 2 h.
 */
export function useFormToken(scope: Scope) {
  const pending = useRef<Promise<string> | null>(null);

  const refresh = useCallback(() => {
    const p = fetch(`/api/form-token?scope=${scope}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ token?: string }>) : null))
      .then((d) => d?.token ?? "")
      .catch(() => "");
    pending.current = p;
    return p;
  }, [scope]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const get = useCallback(() => pending.current ?? refresh(), [refresh]);
  return { get, refresh };
}
