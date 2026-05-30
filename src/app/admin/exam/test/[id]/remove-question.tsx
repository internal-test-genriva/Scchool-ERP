"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { removeQuestionAction } from "../actions";

export function RemoveQuestionButton({
  testId, questionId,
}: { testId: string; questionId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function remove() {
    startTransition(async () => {
      const r = await removeQuestionAction(testId, questionId);
      if (r.ok) { toast.success("Removed"); router.refresh(); }
      else toast.error(r.error);
    });
  }
  return (
    <Button variant="ghost" size="icon" className="size-8 text-rose-600" onClick={remove} disabled={pending}>
      <XIcon className="size-4" />
    </Button>
  );
}
