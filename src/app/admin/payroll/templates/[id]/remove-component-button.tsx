"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { removeTemplateComponentAction } from "../actions";

export function RemoveComponentButton({
  templateId, componentId,
}: { templateId: string; componentId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const r = await removeTemplateComponentAction(templateId, componentId);
      if (r.ok) {
        toast.success("Component removed");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <ConfirmDialog
      title="Remove from template?"
      description="Staff already on this template will lose this component."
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
