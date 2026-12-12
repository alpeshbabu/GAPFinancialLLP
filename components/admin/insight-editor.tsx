"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { INSIGHT_CATEGORIES, INSIGHT_CATEGORY_LABELS, SERVICE_SLUG_LIST } from "@/content/schemas";
import { services } from "@/content/site";
import { MarkdownBody } from "@/components/marketing/markdown-body";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/field";
import { sendJson } from "@/lib/admin-fetch";
import { cn } from "@/lib/cn";
import { slugify } from "@/lib/slugify";

export type InsightDraft = {
  title: string;
  slug: string;
  description: string;
  category: (typeof INSIGHT_CATEGORIES)[number];
  relatedServices: (typeof SERVICE_SLUG_LIST)[number][];
  body: string;
};

const serviceName = (slug: string) => services.find((s) => s.slug === slug)?.name ?? slug;

export function InsightEditor({
  id,
  initial,
  status,
  canPublish,
  canDelete,
}: {
  id?: string;
  initial: InsightDraft;
  status: "DRAFT" | "PUBLISHED";
  canPublish: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = status === "PUBLISHED" && !canPublish;
  const set = <K extends keyof InsightDraft>(k: K, val: InsightDraft[K]) => setV((s) => ({ ...s, [k]: val }));

  const run = async (action: "save" | "publish" | "unpublish") => {
    setBusy(true);
    setMessage(null);
    const res = id ? await sendJson(`/api/admin/insights/${id}`, "PATCH", { ...v, action }) : await sendJson("/api/admin/insights", "POST", v);
    setBusy(false);
    if (!res.ok) {
      setErrors(res.fields);
      setMessage({ tone: "err", text: res.message ?? "Couldn't save." });
      return;
    }
    setErrors({});
    if (!id) return router.push(`/admin/insights/${res.data.id}`);
    setMessage({ tone: "ok", text: action === "publish" ? "Published. It's live on the site." : action === "unpublish" ? "Unpublished. It's now a draft." : "Saved." });
    router.refresh();
  };

  const words = v.body.split(/\s+/).filter(Boolean).length;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="space-y-5 rounded-[12px] border border-line bg-white p-5">
        {locked && <p className="rounded-lg bg-warning-tint p-3 text-sm text-ink">This article is published. Only the owner can edit it.</p>}
        <Field id="i-title" label="Title" required error={errors.title}>
          <Input
            id="i-title"
            value={v.title}
            disabled={locked}
            onChange={(e) => {
              set("title", e.target.value);
              if (!slugTouched) set("slug", slugify(e.target.value).slice(0, 90));
            }}
            aria-invalid={!!errors.title}
          />
        </Field>
        <Field id="i-desc" label="Summary" required error={errors.description} help={`${v.description.length}/170. Shown in the article list and search results.`}>
          <Textarea id="i-desc" className="min-h-20" value={v.description} disabled={locked} onChange={(e) => set("description", e.target.value)} aria-invalid={!!errors.description} />
        </Field>
        <div>
          <div role="tablist" aria-label="Editor mode" className="flex gap-1 border-b border-line">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn("-mb-px border-b-2 px-4 py-2 text-sm capitalize", tab === t ? "border-green font-medium text-ink" : "border-transparent text-slate hover:text-ink")}
              >
                {t}
              </button>
            ))}
            <span className="ml-auto self-center text-xs text-slate">{words} words</span>
          </div>
          {tab === "write" ? (
            <div className="mt-3 space-y-1.5">
              <label htmlFor="i-body" className="sr-only">
                Article body (Markdown)
              </label>
              <Textarea
                id="i-body"
                className="min-h-[420px] font-mono text-sm"
                value={v.body}
                disabled={locked}
                onChange={(e) => set("body", e.target.value)}
                aria-invalid={!!errors.body}
                aria-describedby="i-body-help"
              />
              <p id="i-body-help" className="text-xs text-slate">
                Markdown: <code>## Heading</code>, <code>**bold**</code>, <code>- list</code>, <code>[link](https://…)</code>. Aim for 800–1,200 words. General information only, no guarantees.
              </p>
              {errors.body && <p className="text-sm font-medium text-danger">{errors.body}</p>}
            </div>
          ) : (
            <div className="prose-gap mt-4 max-w-none" data-testid="insight-preview">
              {v.body.trim() ? <MarkdownBody source={v.body} /> : <p className="text-slate">Nothing to preview yet.</p>}
            </div>
          )}
        </div>
      </div>

      <aside className="space-y-5">
        <div className="space-y-4 rounded-[12px] border border-line bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-ink">Status</p>
            {status === "PUBLISHED" ? <Badge tone="green">Published</Badge> : <Badge tone="warning">Draft</Badge>}
          </div>
          {!locked && (
            <Button className="w-full" variant={status === "PUBLISHED" ? "primary" : "outline"} disabled={busy} onClick={() => run("save")}>
              {busy ? "Saving…" : status === "PUBLISHED" ? "Update live article" : id ? "Save draft" : "Create draft"}
            </Button>
          )}
          {id && canPublish && status === "DRAFT" && (
            <Button className="w-full" disabled={busy} onClick={() => run("publish")}>
              Publish
            </Button>
          )}
          {id && canPublish && status === "PUBLISHED" && (
            <Button className="w-full" variant="ghost" disabled={busy} onClick={() => run("unpublish")}>
              Unpublish
            </Button>
          )}
          {!canPublish && <p className="text-xs text-slate">Only the owner (the licensed CPA) can publish. Save your draft and let them know it&apos;s ready.</p>}
          {status === "PUBLISHED" && (
            <Link href={`/insights/${initial.slug}`} target="_blank" className={buttonVariants({ variant: "link", className: "text-sm" })}>
              View on site <ExternalLink className="size-3.5" aria-hidden />
            </Link>
          )}
          {message && (
            <p role="status" className={message.tone === "ok" ? "text-sm text-green" : "text-sm text-danger"}>
              {message.text}
            </p>
          )}
        </div>
        <div className="space-y-4 rounded-[12px] border border-line bg-white p-5">
          <Field id="i-slug" label="URL" required error={errors.slug} help={`/insights/${v.slug || "…"}`}>
            <Input
              id="i-slug"
              value={v.slug}
              disabled={locked}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value.toLowerCase());
              }}
              aria-invalid={!!errors.slug}
            />
          </Field>
          <Field id="i-cat" label="Category" required error={errors.category}>
            <NativeSelect id="i-cat" value={v.category} disabled={locked} onChange={(e) => set("category", e.target.value as InsightDraft["category"])}>
              {INSIGHT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {INSIGHT_CATEGORY_LABELS[c]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <fieldset>
            <legend className="text-sm font-medium text-ink">Related services (1–3)</legend>
            <div className="mt-2 space-y-1">
              {SERVICE_SLUG_LIST.map((s) => (
                <label key={s} className="flex min-h-9 items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--green)]"
                    disabled={locked}
                    checked={v.relatedServices.includes(s)}
                    onChange={(e) => set("relatedServices", e.target.checked ? [...v.relatedServices, s] : v.relatedServices.filter((x) => x !== s))}
                  />
                  {serviceName(s)}
                </label>
              ))}
            </div>
            {errors.relatedServices && <p className="mt-1 text-sm font-medium text-danger">{errors.relatedServices}</p>}
          </fieldset>
        </div>
        {id && canDelete && (
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-danger">
                Delete article
              </Button>
            </DialogTrigger>
            <DialogContent title="Delete this article?" description="This can't be undone. If it's published, it disappears from the site.">
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="outline">Keep</Button>
                </DialogClose>
                <Button
                  variant="danger"
                  onClick={async () => {
                    const res = await sendJson(`/api/admin/insights/${id}`, "DELETE");
                    if (res.ok) {
                      router.push("/admin/insights");
                      router.refresh();
                    }
                  }}
                >
                  Delete permanently
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </aside>
    </div>
  );
}
