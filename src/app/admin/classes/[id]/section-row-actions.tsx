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
import { SectionForm } from "./section-form";
import { deleteSectionAction } from "./actions";

type Section = {
  id: string;
  name: string;
  capacity: number;
  classTeacherId: string | null;
};

type Teacher = {
  id: string;
  firstName: string;
  lastName: string;
  employeeNo: string;
};

export function SectionRowActions({
  classId,
  academicYearId,
  section,
  teachers,
}: {
  classId: string;
  academicYearId: string;
  section: Section;
  teachers: Teacher[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <SectionForm
          mode="edit"
          classId={classId}
          academicYearId={academicYearId}
          section={section}
          teachers={teachers}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          }
        />
        <DropdownMenuSeparator />
        <ConfirmDialog
          title={`Delete section ${section.name}?`}
          description="Sections with enrolled students or timetable entries can't be deleted."
          destructive
          confirmLabel="Delete"
          successMessage="Section deleted"
          onConfirm={async () => {
            const result = await deleteSectionAction(section.id, classId);
            return result.ok ? undefined : { error: result.error };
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
