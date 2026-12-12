import Link from "next/link";
import { notFound } from "next/navigation";
import { InsightEditor, type InsightDraft } from "@/components/admin/insight-editor";
import { currentAdmin } from "@/lib/admin-session";
import { prisma } from "@/lib/db";
import { canPublishInsight, isOwner } from "@/lib/permissions";

export default async function EditInsightPage({ params }: PageProps<"/admin/insights/[id]">) {
  const admin = await currentAdmin();
  const row = await prisma.insight.findUnique({ where: { id: (await params).id } });
  if (!row) notFound();
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate">
        <Link href="/admin/insights" className="hover:text-green">
          Insights
        </Link>{" "}
        / <span className="text-ink">{row.title}</span>
      </nav>
      <h1 className="text-3xl">Edit article</h1>
      <InsightEditor
        id={row.id}
        status={row.status}
        canPublish={canPublishInsight(admin)}
        canDelete={isOwner(admin)}
        initial={{
          title: row.title,
          slug: row.slug,
          description: row.description,
          category: row.category as InsightDraft["category"],
          relatedServices: row.relatedServices as InsightDraft["relatedServices"],
          body: row.body,
        }}
      />
    </div>
  );
}
