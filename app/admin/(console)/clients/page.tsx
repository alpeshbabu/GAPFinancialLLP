import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/admin/page-header";
import { NewClientButton } from "@/components/admin/new-client-button";
import { ClientStatusBadge } from "@/components/admin/client-status-badge";
import { serviceLabel } from "@/content/site";
import { currentAdmin } from "@/lib/admin-session";
import { listClients, teamMembers } from "@/lib/clients";
import { cn } from "@/lib/cn";
import { isOwner } from "@/lib/permissions";
import { CLIENT_STATUS_LABELS, CLIENT_STATUSES, clientListQuerySchema } from "@/lib/validation/portal";

export default async function AdminClientsPage({ searchParams }: PageProps<"/admin/clients">) {
  const admin = await currentAdmin();
  const sp = await searchParams;
  const query = clientListQuerySchema.safeParse({ q: sp.q || undefined, status: sp.status || undefined });
  const { q, status } = query.success ? query.data : {};
  const [clients, team] = await Promise.all([listClients(admin, { q, status }), teamMembers()]);
  const tabs = [{ value: undefined, label: "All" }, ...CLIENT_STATUSES.map((s) => ({ value: s, label: CLIENT_STATUS_LABELS[s] }))];
  const href = (s?: string) => `/admin/clients?${new URLSearchParams({ ...(s ? { status: s } : {}), ...(q ? { q } : {}) })}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        description={
          isOwner(admin)
            ? "Contact details, status, notes and history for every client. Documents live in your client portal."
            : "Clients assigned to you. Documents live in the client portal."
        }
        actions={<NewClientButton team={team.map(({ id, name }) => ({ id, name }))} owner={isOwner(admin)} />}
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Client status" className="flex gap-1 rounded-lg bg-white p-1">
          {tabs.map((t) => (
            <Link
              key={t.label}
              href={href(t.value)}
              aria-current={t.value === status ? "page" : undefined}
              className={cn("rounded-md px-4 py-2 text-sm", t.value === status ? "bg-ink text-white" : "text-slate hover:text-ink")}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form role="search" className="flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="client-q" className="sr-only">
            Search clients
          </label>
          <input id="client-q" name="q" defaultValue={q} placeholder="Search name, email or company" className="min-h-10 w-64 rounded-lg border border-line bg-white px-3 text-sm" />
          <button type="submit" className="rounded-lg bg-ink px-4 text-sm text-white">
            Search
          </button>
        </form>
      </div>
      {clients.length === 0 ? (
        <EmptyState>{q || status ? "No clients match." : "No clients yet. Add one, or use “Add as client” on an inquiry or booking."}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-line bg-white">
          <table className="w-full min-w-[760px] text-left text-sm" data-testid="clients-table">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-slate">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Client</th>
                <th scope="col" className="px-5 py-3 font-medium">Status</th>
                <th scope="col" className="px-5 py-3 font-medium">Services</th>
                <th scope="col" className="px-5 py-3 font-medium">Assigned to</th>
                <th scope="col" className="px-5 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-sand/40">
                  <td className="px-5 py-3.5">
                    <Link href={`/admin/clients/${c.id}`} className="font-medium text-ink hover:text-green">
                      {c.name}
                    </Link>
                    <p className="text-slate">{[c.company, c.email].filter(Boolean).join(" · ")}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <ClientStatusBadge status={c.status} />
                  </td>
                  <td className="px-5 py-3.5 text-slate">{c.services.map(serviceLabel).join(", ") || "—"}</td>
                  <td className="px-5 py-3.5 text-slate">{c.assignedTo?.name ?? "Unassigned"}</td>
                  <td className="px-5 py-3.5 text-slate">
                    <time dateTime={c.updatedAt.toISOString()}>{c.updatedAt.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium" })}</time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
