"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { MoreHorizontalIcon, CheckIcon, BanknoteIcon, XIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { setPayrollStatusAction } from "./actions";

export function PayrollStatusActions({
  id,
  status,
}: {
  id: string;
  status: "DRAFT" | "APPROVED" | "PAID" | "CANCELLED";
}) {
  const [pending, startTransition] = useTransition();

  function transition(next: string, label: string) {
    startTransition(async () => {
      const r = await setPayrollStatusAction(id, next);
      if (r.ok) toast.success(label);
      else toast.error(r.error);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions" disabled={pending}>
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {status === "DRAFT" ? (
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              transition("APPROVED", "Approved");
            }}
          >
            <CheckIcon className="size-4" />
            Approve
          </DropdownMenuItem>
        ) : null}
        {status === "APPROVED" ? (
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              transition("PAID", "Marked paid");
            }}
          >
            <BanknoteIcon className="size-4" />
            Mark paid
          </DropdownMenuItem>
        ) : null}
        {status !== "PAID" && status !== "CANCELLED" ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onSelect={(e) => {
                e.preventDefault();
                transition("CANCELLED", "Cancelled");
              }}
            >
              <XIcon className="size-4" />
              Cancel
            </DropdownMenuItem>
          </>
        ) : null}
        {status === "PAID" ? (
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              transition("APPROVED", "Reverted to approved");
            }}
          >
            Revert to approved
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
