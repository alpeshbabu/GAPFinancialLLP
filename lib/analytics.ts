"use client";
import { track as vercelTrack } from "@vercel/analytics";

/** Typed analytics events (FR-11). Properties must never contain PII. */
type Events = {
  book_started: { service?: string };
  slot_selected: { service?: string };
  /** Fired on /book/requested once the client has submitted a request (the firm confirms it later). */
  booking_requested: { service: string };
  contact_submitted: { service: string };
};

declare global {
  interface Window {
    __gapEvents?: { name: string; props: Record<string, unknown> }[];
  }
}

export function track<E extends keyof Events>(name: E, props: Events[E]) {
  const clean = Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined)) as Record<string, string>;
  vercelTrack(name, clean);
  // Exposed for e2e assertions (US-11.2).
  if (typeof window !== "undefined") (window.__gapEvents ??= []).push({ name, props: clean });
}
