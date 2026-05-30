"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreVerticalIcon, PencilIcon, Trash2Icon, CheckIcon, PhoneIcon, XIcon } from "lucide-react";
import type { InquiryStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { InquiryForm, type InquiryFormValues } from "./inquiry-form";
import { deleteInquiryAction, setStatusAction } from "./actions";

export function InquiryRowActions({ inquiry }: { inquiry: InquiryFormValues }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function act(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    startTransition(async () => {
      const r = await fn();
      if (r.ok) { toast.success(msg); router.refresh(); }
      else toast.error(r.error ?? "Failed");
    });
  }

  function setStatus(status: InquiryStatus) {
    act(() => setStatusAction(inquiry.id!, status), `Marked ${status}`);
  }

  function remove() {
    act(() => deleteInquiryAction(inquiry.id!), "Deleted");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreVerticalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <InquiryForm
          inquiry={inquiry}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" /> Edit
            </DropdownMenuItem>
          }
        />
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setStatus("CONTACTED")} disabled={pending}>
          <PhoneIcon className="size-4" /> Mark contacted
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setStatus("CONVERTED")} disabled={pending}>
          <CheckIcon className="size-4" /> Mark converted
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setStatus("CLOSED")} disabled={pending}>
          <XIcon className="size-4" /> Close
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <ConfirmDialog
          title="Delete inquiry?"
          description="This cannot be undone."
          destructive
          confirmLabel="Delete"
          onConfirm={async () => { remove(); }}
          trigger={
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="text-rose-600"
              disabled={pending}
            >
              <Trash2Icon className="size-4" /> Delete
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
