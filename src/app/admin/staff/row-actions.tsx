"use client";

import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import {
  EyeIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteStaffAction, restoreStaffAction } from "./actions";

export function StaffRowActions({
  id,
  isDeleted,
  name,
}: {
  id: string;
  isDeleted: boolean;
  name: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link href={`/admin/staff/${id}`}>
            <EyeIcon className="size-4" />
            View profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {isDeleted ? (
          <DropdownMenuItem
            disabled={pending}
            onSelect={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const r = await restoreStaffAction(id);
                if (r.ok) toast.success(`${name} restored`);
                else toast.error(r.error);
              });
            }}
          >
            <RotateCcwIcon className="size-4" />
            Restore
          </DropdownMenuItem>
        ) : (
          <ConfirmDialog
            title={`Delete ${name}?`}
            description="Staff are soft-deleted. Reassign any sections they teach first."
            destructive
            confirmLabel="Delete"
            successMessage="Staff deleted"
            onConfirm={async () => {
              const r = await deleteStaffAction(id);
              return r.ok ? undefined : { error: r.error };
            }}
            trigger={
              <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
                <Trash2Icon className="size-4" />
                Delete
              </DropdownMenuItem>
            }
          />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
