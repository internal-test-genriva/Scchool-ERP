"use client";

import { Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteCareerEventAction } from "./actions";

export function DeleteCareerEventButton({
  id,
  staffId,
  label,
}: {
  id: string;
  staffId: string;
  label: string;
}) {
  return (
    <ConfirmDialog
      title={`Delete career event "${label}"?`}
      destructive
      confirmLabel="Delete"
      successMessage="Event deleted"
      onConfirm={async () => {
        const r = await deleteCareerEventAction(id, staffId);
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
