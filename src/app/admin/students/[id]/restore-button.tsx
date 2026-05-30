"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { RotateCcwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { restoreStudentAction } from "../actions";

export function RestoreStudentButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const r = await restoreStudentAction(id);
          if (r.ok) toast.success(`${name} restored`);
          else toast.error(r.error);
        })
      }
    >
      <RotateCcwIcon className="size-4" />
      {pending ? "Restoring…" : "Restore"}
    </Button>
  );
}
