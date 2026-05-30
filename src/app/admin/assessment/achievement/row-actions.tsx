"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { AchievementForm, type AchievementFormValues } from "./achievement-form";
import { deleteAchievementAction } from "./actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };

export function AchievementRowActions({
  achievement, students,
}: { achievement: AchievementFormValues; students: StudentOpt[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const r = await deleteAchievementAction(achievement.id!);
      if (r.ok) { toast.success("Deleted"); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-7">
          <MoreVerticalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <AchievementForm
          achievement={achievement}
          students={students}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" /> Edit
            </DropdownMenuItem>
          }
        />
        <ConfirmDialog
          title="Delete achievement?"
          description="This cannot be undone."
          destructive
          confirmLabel="Delete"
          onConfirm={async () => { remove(); }}
          trigger={
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="text-rose-600"
              disabled={pending}
            >
              <Trash2Icon className="size-4" /> Delete
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
