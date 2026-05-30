"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckIcon, XIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { approveLeaveAction, rejectLeaveAction } from "./actions";

export function ReviewDialog({
  applicationId,
  staffName,
  leaveTypeName,
  daysCount,
  trigger,
  mode,
}: {
  applicationId: string;
  staffName: string;
  leaveTypeName: string;
  daysCount: number;
  trigger: React.ReactNode;
  mode: "approve" | "reject";
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [comment, setComment] = useState("");

  function submit() {
    startTransition(async () => {
      const r =
        mode === "approve"
          ? await approveLeaveAction(applicationId, comment || undefined)
          : await rejectLeaveAction(applicationId, comment || undefined);
      if (r.ok) {
        toast.success(mode === "approve" ? "Leave approved" : "Leave rejected");
        setOpen(false);
      } else {
        toast.error(r.error);
      }
    });
  }

  const isApprove = mode === "approve";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isApprove ? "Approve leave" : "Reject leave"}
          </DialogTitle>
          <DialogDescription>
            {staffName} · {leaveTypeName} · {daysCount} day{daysCount === 1 ? "" : "s"}
            {isApprove
              ? ". This will deduct from balance and auto-mark ON_LEAVE attendance for the date range."
              : ". The staff member will see your reason."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="comment">
            {isApprove ? "Comment (optional)" : "Reason"}
          </Label>
          <Textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder={isApprove ? "Any note for the record" : "Why is this being rejected?"}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={pending}
            className={!isApprove ? "bg-destructive text-white hover:bg-destructive/90" : undefined}
          >
            {isApprove ? <CheckIcon className="size-4" /> : <XIcon className="size-4" />}
            {pending
              ? "Working…"
              : isApprove
                ? "Approve"
                : "Reject"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
