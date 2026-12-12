import { Badge } from "@/components/ui/badge";
import { CLIENT_STATUS_LABELS } from "@/lib/validation/portal";

const TONE = { PROSPECT: "brass", ACTIVE: "green", INACTIVE: "gray" } as const;

export function ClientStatusBadge({ status }: { status: keyof typeof TONE }) {
  return <Badge tone={TONE[status]}>{CLIENT_STATUS_LABELS[status]}</Badge>;
}
