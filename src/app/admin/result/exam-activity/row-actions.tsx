"use client";

import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreHorizontalIcon, EditIcon, Trash2Icon, HashIcon, EyeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ActivityForm, type ActivityFormValues } from "./activity-form";
import { deleteActivityAction } from "./actions";

export function ActivityRowActions({
  row, types, patterns, classes, sections, subjects, years,
}: {
  row: ActivityFormValues;
  types: { id: string; name: string }[];
  patterns: { id: string; name: string }[];
  classes: { id: string; name: string }[];
  sections: { id: string; name: string; classId: string }[];
  subjects: { id: string; name: string }[];
  years: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  function remove() {
    startTransition(async () => {
      const r = await deleteActivityAction(row.id!);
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
        <DropdownMenuItem asChild>
          <Link href={`/admin/result/mark-entry?activityId=${row.id}`}>
            <HashIcon className="mr-2 size-4" />Enter marks
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/admin/result/result-view?activityId=${row.id}`}>
            <EyeIcon className="mr-2 size-4" />View results
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <ActivityForm row={row} types={types} patterns={patterns} classes={classes} sections={sections} subjects={subjects} years={years}
          trigger={<DropdownMenuItem onSelect={(e) => e.preventDefault()}><EditIcon className="mr-2 size-4" />Edit</DropdownMenuItem>} />
        <ConfirmDialog
          title="Delete this activity?"
          description="All entered marks for it will also be removed."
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
