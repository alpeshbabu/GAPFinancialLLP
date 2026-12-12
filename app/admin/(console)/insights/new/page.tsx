import Link from "next/link";
import { InsightEditor } from "@/components/admin/insight-editor";
import { currentAdmin } from "@/lib/admin-session";
import { canPublishInsight, isOwner } from "@/lib/permissions";

export default async function NewInsightPage() {
  const admin = await currentAdmin();
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate">
        <Link href="/admin/insights" className="hover:text-green">
          Insights
        </Link>{" "}
        / <span className="text-ink">New article</span>
      </nav>
      <h1 className="text-3xl">New article</h1>
      <InsightEditor
        status="DRAFT"
        canPublish={canPublishInsight(admin)}
        canDelete={isOwner(admin)}
        initial={{ title: "", slug: "", description: "", category: "tax", relatedServices: [], body: "" }}
      />
    </div>
  );
}
