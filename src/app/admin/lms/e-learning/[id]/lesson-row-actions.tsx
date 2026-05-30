"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteLessonAction } from "../actions";

export function LessonRowActions({ id, courseId }: { id: string; courseId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const r = await deleteLessonAction(id, courseId);
      if (r.ok) { toast.success("Removed"); router.refresh(); }
      else toast.error(r.error);
    });
  }

  return (
    <ConfirmDialog
      title="Remove lesson?"
      description="Student progress for this lesson will be lost."
      destructive
      confirmLabel="Remove"
      onConfirm={async () => { remove(); }}
      trigger={
        <Button variant="ghost" size="icon" className="size-8 text-rose-600" disabled={pending}>
          <Trash2Icon className="size-4" />
        </Button>
      }
    />
  );
}
