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
import { deleteStudentAction, restoreStudentAction } from "./actions";

export function StudentRowActions({
  id,
  isDeleted,
  name,
}: {
  id: string;
  isDeleted: boolean;
  name: string;
}) {
  const [pending, startTransition] = useTransition();

  function handleRestore() {
    startTransition(async () => {
      const r = await restoreStudentAction(id);
      if (r.ok) toast.success(`${name} restored`);
      else toast.error(r.error);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link href={`/admin/students/${id}`}>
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
              handleRestore();
            }}
          >
            <RotateCcwIcon className="size-4" />
            Restore
          </DropdownMenuItem>
        ) : (
          <ConfirmDialog
            title={`Delete ${name}?`}
            description="The student is soft-deleted. Historical attendance, fees, and exam records are preserved and can be restored."
            destructive
            confirmLabel="Delete"
            successMessage="Student deleted"
            onConfirm={async () => {
              const r = await deleteStudentAction(id);
              return r.ok ? undefined : { error: r.error };
            }}
            trigger={
              <DropdownMenuItem
                variant="destructive"
                onSelect={(e) => e.preventDefault()}
              >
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
