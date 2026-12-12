"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { ClientForm } from "./client-form";

export function NewClientButton({ team, owner }: { team: { id: string; name: string }[]; owner: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" aria-hidden />
          New client
        </Button>
      </DialogTrigger>
      <DialogContent title="New client" description="Contact details only. Documents and tax IDs belong in the client portal." className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <ClientForm team={team} owner={owner} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
