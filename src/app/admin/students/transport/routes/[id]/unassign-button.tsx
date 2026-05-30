"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { unassignStudentAction } from "../../actions";

export function UnassignButton({ id, routeId }: { id: string; routeId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function unassign() {
    startTransition(async () => {
      const r = await unassignStudentAction(id, routeId);
      if (r.ok) {
        toast.success("Unassigned");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <ConfirmDialog
      title="Unassign student?"
      description="The assignment will be closed effective today."
      confirmLabel="Unassign"
      onConfirm={async () => { unassign(); }}
      trigger={
        <Button variant="ghost" size="icon" className="size-8" disabled={pending}>
          <XIcon className="size-4" />
        </Button>
      }
    />
  );
}
