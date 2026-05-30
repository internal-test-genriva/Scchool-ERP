"use client";

import { Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteHolidayAction } from "./actions";

export function DeleteHolidayButton({ id, name }: { id: string; name: string }) {
  return (
    <ConfirmDialog
      title={`Delete "${name}"?`}
      description="Removing a holiday adds the day back into working-day counts for payroll."
      destructive
      confirmLabel="Delete"
      successMessage="Holiday deleted"
      onConfirm={async () => {
        const r = await deleteHolidayAction(id);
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
