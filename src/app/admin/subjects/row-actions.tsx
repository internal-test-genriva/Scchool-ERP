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
import { SubjectForm } from "./subject-form";
import { deleteSubjectAction } from "./actions";

type Subject = { id: string; name: string; code: string };

export function SubjectRowActions({ subject }: { subject: Subject }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <SubjectForm
          mode="edit"
          subject={subject}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          }
        />
        <DropdownMenuSeparator />
        <ConfirmDialog
          title={`Delete ${subject.name}?`}
          description="Subjects that are mapped to classes, taught by staff, or scheduled in periods or exams can't be deleted."
          destructive
          confirmLabel="Delete"
          successMessage="Subject deleted"
          onConfirm={async () => {
            const r = await deleteSubjectAction(subject.id);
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
