"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Trash2Icon } from "lucide-react";
import { deleteAssignmentAction } from "./actions";

export function DeleteAssignmentButton({ id, label }: { id: string; label: string }) {
  return (
    <ConfirmDialog
      title={`Delete quota for ${label}?`}
      description="This removes the allocation row and the ASSIGN/CARRY-FORWARD ledger entries. Taken leaves stay recorded."
      destructive
      confirmLabel="Delete"
      successMessage="Quota removed"
      onConfirm={async () => {
        const r = await deleteAssignmentAction(id);
        return r.ok ? undefined : { error: r.error };
      }}
      trigger={
        <Button variant="ghost" size="icon" aria-label="Delete">
          <Trash2Icon className="size-4 text-rose-600" />
        </Button>
      }
    />
  );
}
