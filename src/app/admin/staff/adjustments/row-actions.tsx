"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { MoreHorizontalIcon, XIcon, Trash2Icon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { cancelAdjustmentAction, deleteAdjustmentAction } from "./actions";

export function AdjustmentRowActions({
  id,
  status,
}: {
  id: string;
  status: "PENDING" | "APPLIED" | "CANCELLED";
}) {
  const [pending, startTransition] = useTransition();

  function cancel() {
    startTransition(async () => {
      const r = await cancelAdjustmentAction(id);
      if (r.ok) toast.success("Cancelled");
      else toast.error(r.error);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions" disabled={pending}>
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {status === "PENDING" ? (
          <DropdownMenuItem
            variant="destructive"
            onSelect={(e) => { e.preventDefault(); cancel(); }}
          >
            <XIcon className="size-4" />
            Cancel
          </DropdownMenuItem>
        ) : null}
        {status === "PENDING" || status === "CANCELLED" ? (
          <>
            {status === "PENDING" ? <DropdownMenuSeparator /> : null}
            <ConfirmDialog
              title="Delete this adjustment?"
              description="Only pending or cancelled adjustments can be deleted."
              destructive
              confirmLabel="Delete"
              successMessage="Adjustment deleted"
              onConfirm={async () => {
                const r = await deleteAdjustmentAction(id);
                return r.ok ? undefined : { error: r.error };
              }}
              trigger={
                <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
                  <Trash2Icon className="size-4" />
                  Delete
                </DropdownMenuItem>
              }
            />
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
