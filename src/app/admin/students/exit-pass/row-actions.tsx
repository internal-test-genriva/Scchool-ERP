"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreVerticalIcon, CheckIcon, XIcon, LogInIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { approveExitPassAction, rejectExitPassAction, markReturnedAction } from "./actions";

export function ExitRowActions({
  id, status,
}: { id: string; status: "PENDING" | "APPROVED" | "ACTIVE" | "RETURNED" | "EXPIRED" | "REJECTED" }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function act(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    startTransition(async () => {
      const r = await fn();
      if (r.ok) { toast.success(msg); router.refresh(); }
      else toast.error(r.error ?? "Failed");
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreVerticalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {status === "PENDING" ? (
          <>
            <DropdownMenuItem disabled={pending} onSelect={() => act(() => approveExitPassAction(id), "Approved")}>
              <CheckIcon className="size-4" /> Approve
            </DropdownMenuItem>
            <DropdownMenuItem disabled={pending} onSelect={() => act(() => rejectExitPassAction(id), "Rejected")} className="text-rose-600">
              <XIcon className="size-4" /> Reject
            </DropdownMenuItem>
          </>
        ) : null}
        {(status === "APPROVED" || status === "ACTIVE") ? (
          <DropdownMenuItem disabled={pending} onSelect={() => act(() => markReturnedAction(id), "Marked returned")}>
            <LogInIcon className="size-4" /> Mark returned
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
