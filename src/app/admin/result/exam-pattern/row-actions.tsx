"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreHorizontalIcon, EditIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PatternForm, type PatternFormValues } from "./pattern-form";
import { deletePatternAction } from "./actions";

export function PatternRowActions({ row }: { row: PatternFormValues }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  function remove() {
    startTransition(async () => {
      const r = await deletePatternAction(row.id!);
      if (r.ok) { toast.success("Deleted"); router.refresh(); }
      else toast.error(r.error);
    });
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8"><MoreHorizontalIcon className="size-4" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <PatternForm row={row} trigger={
          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
            <EditIcon className="mr-2 size-4" />Edit
          </DropdownMenuItem>
        } />
        <ConfirmDialog
          title="Delete this pattern?"
          description="Activities using it must be unassigned first."
          confirmLabel="Delete"
          onConfirm={async () => { remove(); }}
          trigger={
            <DropdownMenuItem className="text-rose-600" onSelect={(e) => e.preventDefault()}>
              <Trash2Icon className="mr-2 size-4" />Delete
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
