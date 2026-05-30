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
import { DepartmentForm } from "./department-form";
import { deleteDepartmentAction } from "./actions";

type Department = {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  headId?: string | null;
};

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };

export function DepartmentRowActions({
  department,
  staff,
}: {
  department: Department;
  staff: StaffOption[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DepartmentForm
          mode="edit"
          department={department}
          staff={staff}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          }
        />
        <DropdownMenuSeparator />
        <ConfirmDialog
          title={`Delete ${department.name}?`}
          description="Move all members to another department first. This action can't be undone."
          destructive
          confirmLabel="Delete"
          successMessage="Department deleted"
          onConfirm={async () => {
            const r = await deleteDepartmentAction(department.id);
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
