import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { PageHeader, Panel } from "@/components/admin/page-header";
import { currentAdmin } from "@/lib/admin-session";
import { ROLE_LABELS } from "@/lib/permissions";

export default async function AccountPage() {
  const admin = await currentAdmin();
  return (
    <div className="space-y-6">
      <PageHeader title="My account" description={`${admin.name} · ${admin.email} · ${ROLE_LABELS[admin.role]}`} />
      <Panel title="Password">
        <ChangePasswordForm />
      </Panel>
    </div>
  );
}
