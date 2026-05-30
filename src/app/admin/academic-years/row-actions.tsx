"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  CheckCircle2Icon,
  MoreHorizontalIcon,
  PencilIcon,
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
import { AcademicYearForm } from "./academic-year-form";
import {
  deleteAcademicYearAction,
  setActiveAcademicYearAction,
} from "./actions";

type Year = {
  id: string;
  name: string;
  startDate: Date | string;
  endDate: Date | string;
  isActive: boolean;
};

export function YearRowActions({ year }: { year: Year }) {
  const [pending, startTransition] = useTransition();

  function handleSetActive() {
    startTransition(async () => {
      const result = await setActiveAcademicYearAction(year.id);
      if (result.ok) toast.success(`${year.name} is now the active year`);
      else toast.error(result.error);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <AcademicYearForm
          mode="edit"
          year={year}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          }
        />

        {!year.isActive ? (
          <DropdownMenuItem
            disabled={pending}
            onSelect={(e) => {
              e.preventDefault();
              handleSetActive();
            }}
          >
            <CheckCircle2Icon className="size-4" />
            Set as active
          </DropdownMenuItem>
        ) : null}

        <DropdownMenuSeparator />

        <ConfirmDialog
          title={`Delete ${year.name}?`}
          description="This is irreversible. Only empty years (no sections, fees, exams, or enrolments) can be deleted."
          destructive
          confirmLabel="Delete"
          successMessage="Academic year deleted"
          onConfirm={async () => {
            const result = await deleteAcademicYearAction(year.id);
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
