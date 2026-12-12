"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { sendJson } from "@/lib/admin-fetch";

export function DeleteClientButton({ clientId, name }: { clientId: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-danger">
          Delete client record
        </Button>
      </DialogTrigger>
      <DialogContent title={`Delete ${name}?`} description="This permanently removes the client record and its activity log. Their bookings and inquiries are kept.">
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="outline">Keep</Button>
          </DialogClose>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const res = await sendJson(`/api/admin/clients/${clientId}`, "DELETE");
              setBusy(false);
              if (res.ok) {
                router.push("/admin/clients");
                router.refresh();
              }
            }}
          >
            {busy ? "Deleting…" : "Delete permanently"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
