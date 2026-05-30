"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";
import { cancelOwnLeaveAction } from "./actions";

export function CancelOwnLeaveButton({ id }: { id: string }) {
  return (
    <ConfirmDialog
      title="Cancel this leave application?"
      description="If it was already approved, the balance and ON_LEAVE attendance rows will be reversed."
      destructive
      confirmLabel="Cancel application"
      successMessage="Application cancelled"
      onConfirm={async () => {
        const r = await cancelOwnLeaveAction(id);
        return r.ok ? undefined : { error: r.error };
      }}
      trigger={
        <Button size="sm" variant="ghost">
          <XIcon className="size-3.5" />
          Cancel
        </Button>
      }
    />
  );
}
