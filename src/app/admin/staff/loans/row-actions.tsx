"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  MoreHorizontalIcon,
  CheckIcon,
  BanknoteIcon,
  XIcon,
  Trash2Icon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteLoanAction, setLoanStatusAction } from "./actions";

export function LoanRowActions({
  id,
  status,
}: {
  id: string;
  status: "REQUESTED" | "APPROVED" | "DISBURSED" | "CLOSED" | "CANCELLED";
}) {
  const [pending, startTransition] = useTransition();

  function setStatus(next: string, label: string) {
    startTransition(async () => {
      const r = await setLoanStatusAction(id, next);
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
        {status === "REQUESTED" ? (
          <DropdownMenuItem
            onSelect={(e) => { e.preventDefault(); setStatus("APPROVED", "Approved"); }}
          >
            <CheckIcon className="size-4" />
            Approve
          </DropdownMenuItem>
        ) : null}
        {status === "APPROVED" ? (
          <DropdownMenuItem
            onSelect={(e) => { e.preventDefault(); setStatus("DISBURSED", "Disbursed — EMI starts next month"); }}
          >
            <BanknoteIcon className="size-4" />
            Mark disbursed
          </DropdownMenuItem>
        ) : null}
        {status === "DISBURSED" ? (
          <DropdownMenuItem
            onSelect={(e) => { e.preventDefault(); setStatus("CLOSED", "Loan closed"); }}
          >
            <CheckIcon className="size-4" />
            Close (early)
          </DropdownMenuItem>
        ) : null}
        {status !== "CLOSED" && status !== "CANCELLED" ? (
          <DropdownMenuItem
            variant="destructive"
            onSelect={(e) => { e.preventDefault(); setStatus("CANCELLED", "Loan cancelled"); }}
          >
            <XIcon className="size-4" />
            Cancel
          </DropdownMenuItem>
        ) : null}
        {status === "REQUESTED" || status === "CANCELLED" ? (
          <>
            <DropdownMenuSeparator />
            <ConfirmDialog
              title="Delete this loan?"
              description="Only REQUESTED or CANCELLED loans can be deleted."
              destructive
              confirmLabel="Delete"
              successMessage="Loan deleted"
              onConfirm={async () => {
                const r = await deleteLoanAction(id);
                return r.ok ? undefined : { error: r.error };
              }}
              trigger={
                <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
                  <Trash2Icon className="size-4" />
                  Delete
                </DropdownMenuItem>
              }
            />
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
