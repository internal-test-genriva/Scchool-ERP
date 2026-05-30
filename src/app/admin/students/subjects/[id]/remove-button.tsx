"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { removeStudentSubjectAction } from "../actions";

export function RemoveButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const r = await removeStudentSubjectAction(id);
      if (r.ok) {
        toast.success("Removed");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <ConfirmDialog
      title="Remove student from subject?"
      description="The student will no longer be opted into this subject."
      confirmLabel="Remove"
      destructive
      onConfirm={async () => { remove(); }}
      trigger={
        <Button variant="ghost" size="icon" className="size-8 text-rose-600" disabled={pending}>
          <Trash2Icon className="size-4" />
        </Button>
      }
    />
  );
}
