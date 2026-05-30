"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreHorizontalIcon, EditIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EntryForm, type EntryFormValues } from "./entry-form";
import { deleteEntryAction } from "./actions";

export function EntryRowActions({ row, years }: { row: EntryFormValues; years: { id: string; name: string }[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  function remove() {
    startTransition(async () => {
      const r = await deleteEntryAction(row.id!);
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
        <EntryForm row={row} years={years} trigger={
          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
            <EditIcon className="mr-2 size-4" />Edit
          </DropdownMenuItem>
        } />
        <ConfirmDialog
          title="Delete this entry?"
          description="This cannot be undone."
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
