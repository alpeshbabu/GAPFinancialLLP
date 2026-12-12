import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/marketing/logo";
import { Badge } from "@/components/ui/badge";
import { newInquiryCount } from "@/lib/admin-queries";
import { currentAdmin } from "@/lib/admin-session";
import { isOwner, ROLE_LABELS } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin | GAP Financial", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  const newCount = await newInquiryCount();
  return (
    <div className="min-h-dvh bg-sand/50 lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center px-5">
          <Logo />
        </div>
        <AdminNav newInquiries={newCount} owner={isOwner(admin)} />
      </aside>
      <div className="min-w-0">
        <header className="flex h-16 items-center justify-end gap-2 border-b border-line bg-white px-6 text-sm text-slate">
          <span>
            Signed in as <span className="ml-1 font-medium text-ink">{admin.email}</span>
          </span>
          <Badge tone={isOwner(admin) ? "brass" : "neutral"}>{ROLE_LABELS[admin.role]}</Badge>
        </header>
        <main id="main" className="mx-auto max-w-[1200px] p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
