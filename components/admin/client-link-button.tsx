"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, UserRound } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { sendJson } from "@/lib/admin-fetch";

/** "View client" when the email is already a client; otherwise "Add as client", prefilled from the source record. */
export function ClientLinkButton({ clientId, source }: { clientId?: string; source: { fromInquiryId: string } | { fromBookingId: string } }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (clientId)
    return (
      <Link href={`/admin/clients/${clientId}`} className={buttonVariants({ size: "sm", variant: "outline" })}>
        <UserRound className="size-4" aria-hidden />
        View client
      </Link>
    );
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await sendJson("/api/admin/clients", "POST", source);
          setBusy(false);
          if ((res.ok || res.status === 409) && res.data.id) router.push(`/admin/clients/${res.data.id}`);
          else setError(res.message ?? "Couldn't create the client.");
        }}
      >
        <UserPlus className="size-4" aria-hidden />
        {busy ? "Adding…" : "Add as client"}
      </Button>
      {error && (
        <span role="alert" className="text-sm text-danger">
          {error}
        </span>
      )}
    </>
  );
}
