import type { ReactNode } from "react";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[12px] border border-line bg-white ${className ?? ""}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-display text-base font-semibold text-ink">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function OwnerOnlyNotice({ what }: { what: string }) {
  return (
    <div className="mt-6 rounded-[12px] border border-line bg-white p-10 text-center">
      <p className="font-medium text-ink">Only the firm owner can manage {what}.</p>
      <p className="mt-1 text-sm text-slate">Ask the owner if something here needs to change.</p>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-[12px] border border-dashed border-line bg-white p-10 text-center text-slate">{children}</p>;
}
