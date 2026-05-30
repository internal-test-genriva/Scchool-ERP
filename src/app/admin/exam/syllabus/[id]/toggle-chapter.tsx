"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { CheckIcon, CircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleChapterAction } from "../actions";

export function ToggleChapterButton({
  id, syllabusId, completed,
}: { id: string; syllabusId: string; completed: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      const r = await toggleChapterAction(id, syllabusId);
      if (r.ok) {
        toast.success(completed ? "Marked incomplete" : "Marked complete");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className={cn(
        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors",
        completed
          ? "border-emerald-500 bg-emerald-500 text-white"
          : "border-[#d9d2c4] bg-white text-transparent hover:border-brand-500",
      )}
      aria-label={completed ? "Mark incomplete" : "Mark complete"}
    >
      {completed ? <CheckIcon className="size-3.5" /> : <CircleIcon className="size-3.5 opacity-0" />}
    </button>
  );
}
