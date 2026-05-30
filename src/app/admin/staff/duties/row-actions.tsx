"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  MoreHorizontalIcon, CheckIcon, XIcon, Trash2Icon,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteDutyAction, setDutyStatusAction } from "./actions";

export function DutyRowActions({
  id,
  status,
}: {
  id: string;
  status: "PLANNED" | "COMPLETED" | "CANCELLED";
}) {
  const [pending, startTransition] = useTransition();

  function change(next: string, label: string) {
    startTransition(async () => {
      const r = await setDutyStatusAction(id, next);
      if (r.ok) toast.success(label);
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
        {status === "PLANNED" ? (
          <>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); change("COMPLETED", "Marked completed"); }}>
              <CheckIcon className="size-4" />
              Mark completed
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onSelect={(e) => { e.preventDefault(); change("CANCELLED", "Cancelled"); }}
            >
              <XIcon className="size-4" />
              Cancel
            </DropdownMenuItem>
          </>
        ) : null}
        {status === "COMPLETED" ? (
          <DropdownMenuItem onSelect={(e) => { e.preventDefault(); change("PLANNED", "Reverted to planned"); }}>
            Revert to planned
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <ConfirmDialog
          title="Delete this duty?"
          description="Removes the duty and all assignments."
          destructive
          confirmLabel="Delete"
          successMessage="Duty deleted"
          onConfirm={async () => {
            const r = await deleteDutyAction(id);
            return r.ok ? undefined : { error: r.error };
          }}
          trigger={
            <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
              <Trash2Icon className="size-4" />
              Delete
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
