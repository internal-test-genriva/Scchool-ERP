"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreVerticalIcon, MessageSquareIcon, CheckIcon, XIcon, Trash2Icon } from "lucide-react";
import type { FeedbackStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteFeedbackAction, respondFeedbackAction, setFeedbackStatusAction } from "./actions";

export function FeedbackRowActions({
  id, status,
}: { id: string; status: FeedbackStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [respondOpen, setRespondOpen] = useState(false);
  const [respondedBy, setRespondedBy] = useState("");
  const [response, setResponse] = useState("");
  const [newStatus, setNewStatus] = useState<FeedbackStatus>("RESOLVED");

  function act(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    startTransition(async () => {
      const r = await fn();
      if (r.ok) { toast.success(msg); router.refresh(); }
      else toast.error(r.error ?? "Failed");
    });
  }

  function setStatus(s: FeedbackStatus) {
    act(() => setFeedbackStatusAction(id, s), `Marked ${s}`);
  }

  function remove() {
    act(() => deleteFeedbackAction(id), "Deleted");
  }

  function submitResponse(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("response", response);
    fd.set("respondedBy", respondedBy);
    fd.set("status", newStatus);
    startTransition(async () => {
      const r = await respondFeedbackAction(id, fd);
      if (r.ok) {
        toast.success("Response saved");
        setRespondOpen(false);
        setResponse("");
        setRespondedBy("");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-8">
            <MoreVerticalIcon className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setRespondOpen(true)}>
            <MessageSquareIcon className="size-4" /> Respond
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {status !== "UNDER_REVIEW" ? (
            <DropdownMenuItem onSelect={() => setStatus("UNDER_REVIEW")} disabled={pending}>
              <CheckIcon className="size-4" /> Mark under review
            </DropdownMenuItem>
          ) : null}
          {status !== "RESOLVED" ? (
            <DropdownMenuItem onSelect={() => setStatus("RESOLVED")} disabled={pending}>
              <CheckIcon className="size-4" /> Mark resolved
            </DropdownMenuItem>
          ) : null}
          {status !== "CLOSED" ? (
            <DropdownMenuItem onSelect={() => setStatus("CLOSED")} disabled={pending}>
              <XIcon className="size-4" /> Close
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <ConfirmDialog
            title="Delete feedback?"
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

      <Sheet open={respondOpen} onOpenChange={setRespondOpen}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Respond to feedback</SheetTitle>
            <SheetDescription>Your response is logged with timestamp.</SheetDescription>
          </SheetHeader>
          <form onSubmit={submitResponse} className="space-y-4 p-4">
            <div className="space-y-1.5">
              <Label>Response</Label>
              <Textarea rows={6} value={response} onChange={(e) => setResponse(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Responded by</Label>
                <Input value={respondedBy} onChange={(e) => setRespondedBy(e.target.value)} placeholder="Optional" />
              </div>
              <div className="space-y-1.5">
                <Label>Set status to</Label>
                <Select value={newStatus} onValueChange={(v) => setNewStatus((v ?? "RESOLVED") as FeedbackStatus)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UNDER_REVIEW">Under review</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setRespondOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save response"}</Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
