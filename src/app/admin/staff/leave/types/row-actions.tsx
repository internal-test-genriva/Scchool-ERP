"use client";

import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { LeaveTypeForm } from "./leave-type-form";
import { deleteLeaveTypeAction } from "./actions";

type LT = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  color: string;
  isPaid: boolean;
  sortOrder: number;
  active: boolean;
};

export function LeaveTypeRowActions({ leaveType }: { leaveType: LT }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <LeaveTypeForm
          mode="edit"
          leaveType={leaveType}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          }
        />
        <DropdownMenuSeparator />
        <ConfirmDialog
          title={`Delete ${leaveType.name}?`}
          description="Only types with no applications, assignments, or ledger entries can be deleted. Deactivate instead to preserve history."
          destructive
          confirmLabel="Delete"
          successMessage="Leave type deleted"
          onConfirm={async () => {
            const r = await deleteLeaveTypeAction(leaveType.id);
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
