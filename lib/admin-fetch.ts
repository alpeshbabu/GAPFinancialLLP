/** Small JSON helper for admin client components. Never throws. */
export type JsonResult<T = Record<string, unknown>> = {
  ok: boolean;
  status: number;
  data: T & { id?: string };
  message?: string;
  fields: Record<string, string>;
};

export async function sendJson<T = Record<string, unknown>>(url: string, method: "POST" | "PATCH" | "PUT" | "DELETE", body?: unknown): Promise<JsonResult<T>> {
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data, message: data?.error?.message, fields: data?.error?.fields ?? {} };
  } catch {
    return { ok: false, status: 0, data: {} as T & { id?: string }, message: "Network error. Check your connection and try again.", fields: {} };
  }
}
