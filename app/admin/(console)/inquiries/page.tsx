import { InquiriesTable } from "@/components/admin/inquiries-table";
import { toInquiry } from "@/lib/admin-api";
import { clientIdsByEmail } from "@/lib/clients";
import { prisma } from "@/lib/db";

export default async function AdminInquiriesPage() {
  const rows = await prisma.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const clientIds = await clientIdsByEmail(rows.map((r) => r.email));
  return (
    <div>
      <h1 className="text-3xl">Inquiries</h1>
      <p className="mt-1 text-sm text-slate">Newest first. Mark each one once you&apos;ve replied.</p>
      <InquiriesTable inquiries={rows.map(toInquiry)} clientIds={clientIds} />
    </div>
  );
}
