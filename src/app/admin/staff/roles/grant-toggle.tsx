"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { CheckIcon, MinusIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleGrantAction } from "./actions";

export function GrantToggle({
  permissionId,
  role,
  isDefault,
  isExtra,
}: {
  permissionId: string;
  role: string;
  isDefault: boolean;
  isExtra: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const enabled = isDefault || isExtra;

  function toggle() {
    if (isDefault) {
      toast.info("This permission is built into the role and can't be revoked here.");
      return;
    }
    startTransition(async () => {
      const r = await toggleGrantAction(permissionId, role, !isExtra);
      if (!r.ok) toast.error(r.error);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending || isDefault}
      className={cn(
        "flex size-7 items-center justify-center rounded-md border transition-colors",
        enabled
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-border text-muted-foreground hover:bg-muted",
        isDefault && "cursor-default",
        pending && "opacity-50",
      )}
      title={
        isDefault
          ? "Default for this role"
          : isExtra
            ? "Granted (click to revoke)"
            : "Click to grant"
      }
    >
      {enabled ? <CheckIcon className="size-4" /> : <MinusIcon className="size-4" />}
    </button>
  );
}
