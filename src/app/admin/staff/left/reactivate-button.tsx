"use client";

import { RotateCcwIcon } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { reactivateAction } from "./actions";

export function ReactivateButton({ staffId, staffName }: { staffId: string; staffName: string }) {
  return (
    <ConfirmDialog
      title={`Reactivate ${staffName}?`}
      description="Brings the staff back to active status. Separation reason and checklist are cleared."
      confirmLabel="Reactivate"
      successMessage="Reactivated"
      onConfirm={async () => {
        const r = await reactivateAction(staffId);
        return r.ok ? undefined : { error: r.error };
      }}
      trigger={
        <Button size="sm" variant="outline">
          <RotateCcwIcon className="size-3.5" />
          Reactivate
        </Button>
      }
    />
  );
}
