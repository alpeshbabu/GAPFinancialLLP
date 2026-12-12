"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

type Item = { slug: string; title: string; description: string; date: string; category: string; readingMinutes: number; draft: boolean };

type Props = { items: Item[]; categories: { value: string; label: string }[] };

// ?category= is read from the URL on the client; the prerendered HTML shows every article.
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("popstate", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("popstate", cb);
  };
}
const readCategory = () => new URLSearchParams(window.location.search).get("category");

export function InsightsList({ items, categories }: Props) {
  const active = useSyncExternalStore(subscribe, readCategory, () => null);
  const shown = active ? items.filter((i) => i.category === active) : items;
  const labelOf = (c: string) => categories.find((x) => x.value === c)?.label ?? c;

  const select = (value: string | null) => {
    const url = value ? `${window.location.pathname}?category=${value}` : window.location.pathname;
    window.history.replaceState(null, "", url); // Next.js syncs native history updates with its router
    listeners.forEach((l) => l());
  };

  return (
    <>
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
        {[{ value: null as string | null, label: "All" }, ...categories].map((c) => {
          const pressed = active === c.value;
          return (
            <button
              key={c.label}
              type="button"
              aria-pressed={pressed}
              onClick={() => select(c.value)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-[15px]",
                pressed ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-green hover:text-green",
              )}
            >
              {c.label}
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} article{shown.length === 1 ? "" : "s"} shown
      </p>
      {shown.length === 0 ? (
        <p className="mt-10 text-slate">No articles in this category yet.</p>
      ) : (
        <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3" data-testid="insight-cards">
          {shown.map((a) => (
            <li key={a.slug}>
              <article className="relative flex h-full flex-col rounded-[12px] border border-line p-6 hover:shadow-md" data-category={a.category}>
                <div className="flex items-center gap-2">
                  <Badge tone="brass" data-testid="insight-category">{labelOf(a.category)}</Badge>
                  {a.draft && <Badge tone="warning">Draft</Badge>}
                </div>
                <h2 className="mt-4 text-xl leading-snug">
                  <Link href={`/insights/${a.slug}`} className="after:absolute after:inset-0 hover:text-green">
                    {a.title}
                  </Link>
                </h2>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-slate">{a.description}</p>
                <p className="mt-4 text-sm text-slate">
                  <time dateTime={a.date} data-testid="insight-date">
                    {new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(a.date))}
                  </time>
                  <span aria-hidden> · </span>
                  <span data-testid="insight-reading">{a.readingMinutes} min read</span>
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
