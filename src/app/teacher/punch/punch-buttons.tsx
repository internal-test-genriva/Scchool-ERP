"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { LogInIcon, LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { punchAction } from "./actions";

export function PunchButtons({ canPunchIn, canPunchOut }: { canPunchIn: boolean; canPunchOut: boolean }) {
  const [pending, startTransition] = useTransition();

  function punch(type: "IN" | "OUT") {
    startTransition(async () => {
      const r = await punchAction(type);
      if (r.ok) toast.success(`Punched ${r.type}`);
      else toast.error(r.error);
    });
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Button
        type="button"
        size="lg"
        disabled={pending || !canPunchIn}
        onClick={() => punch("IN")}
        className={cn(
          "h-24 text-base",
          !canPunchIn && "opacity-50",
        )}
      >
        <LogInIcon className="size-5" />
        Punch IN
      </Button>
      <Button
        type="button"
        size="lg"
        variant="outline"
        disabled={pending || !canPunchOut}
        onClick={() => punch("OUT")}
        className={cn(
          "h-24 text-base",
          !canPunchOut && "opacity-50",
        )}
      >
        <LogOutIcon className="size-5" />
        Punch OUT
      </Button>
    </div>
  );
}
