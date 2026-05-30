"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { removeOverrideAction } from "./actions";

export function RemoveOverrideButton({
  staffId, componentId,
}: { staffId: string; componentId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const r = await removeOverrideAction(staffId, componentId);
      if (r.ok) {
        toast.success("Removed");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Button variant="ghost" size="icon" className="size-8" onClick={remove} disabled={pending}>
      <XIcon className="size-3.5" />
    </Button>
  );
}
