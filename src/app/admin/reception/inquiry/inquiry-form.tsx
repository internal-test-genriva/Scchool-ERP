"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createInquiryAction, updateInquiryAction } from "./actions";

export type InquiryFormValues = {
  id?: string;
  name?: string;
  phone?: string | null;
  email?: string | null;
  purpose?: string;
  classOfInterest?: string | null;
  childName?: string | null;
  source?: string;
  referredBy?: string | null;
  notes?: string | null;
  status?: string;
  assignedTo?: string | null;
  followUpAt?: Date | string | null;
};

function toDateInput(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function InquiryForm({
  inquiry, trigger,
}: { inquiry?: InquiryFormValues; trigger?: React.ReactNode } = {}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = inquiry?.id ? "edit" : "create";

  const [purpose, setPurpose] = useState(inquiry?.purpose ?? "GENERAL");
  const [source, setSource] = useState(inquiry?.source ?? "WALK_IN");
  const [status, setStatus] = useState(inquiry?.status ?? "NEW");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("purpose", purpose);
    fd.set("source", source);
    fd.set("status", status);

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createInquiryAction(fd)
          : await updateInquiryAction(inquiry!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Inquiry logged" : "Inquiry updated");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger ?? <Button><PlusIcon className="size-4" />New inquiry</Button>}
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "Log new inquiry" : "Edit inquiry"}</SheetTitle>
          <SheetDescription>Capture visitor details and what they came in for.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Visitor name</Label>
            <Input name="name" defaultValue={inquiry?.name ?? ""} required placeholder="Rajesh Sharma" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input name="phone" type="tel" defaultValue={inquiry?.phone ?? ""} placeholder="+91 99999 99999" />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input name="email" type="email" defaultValue={inquiry?.email ?? ""} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Purpose</Label>
              <Select value={purpose} onValueChange={(v) => setPurpose(v ?? "GENERAL")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMISSION">Admission</SelectItem>
                  <SelectItem value="TRANSPORT">Transport</SelectItem>
                  <SelectItem value="GENERAL">General</SelectItem>
                  <SelectItem value="COMPLAINT">Complaint</SelectItem>
                  <SelectItem value="EVENT">Event</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Source</Label>
              <Select value={source} onValueChange={(v) => setSource(v ?? "WALK_IN")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="WALK_IN">Walk-in</SelectItem>
                  <SelectItem value="PHONE">Phone</SelectItem>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="WEBSITE">Website</SelectItem>
                  <SelectItem value="REFERRAL">Referral</SelectItem>
                  <SelectItem value="ADVERTISEMENT">Advertisement</SelectItem>
                  <SelectItem value="SOCIAL_MEDIA">Social media</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {purpose === "ADMISSION" ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Child name</Label>
                <Input name="childName" defaultValue={inquiry?.childName ?? ""} placeholder="Aarav Sharma" />
              </div>
              <div className="space-y-1.5">
                <Label>Class of interest</Label>
                <Input name="classOfInterest" defaultValue={inquiry?.classOfInterest ?? ""} placeholder="Class 5" />
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Referred by</Label>
              <Input name="referredBy" defaultValue={inquiry?.referredBy ?? ""} placeholder="Optional" />
            </div>
            <div className="space-y-1.5">
              <Label>Assigned to</Label>
              <Input name="assignedTo" defaultValue={inquiry?.assignedTo ?? ""} placeholder="Counsellor name" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "NEW")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NEW">New</SelectItem>
                  <SelectItem value="CONTACTED">Contacted</SelectItem>
                  <SelectItem value="FOLLOW_UP">Follow-up</SelectItem>
                  <SelectItem value="CONVERTED">Converted</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Follow-up on</Label>
              <Input name="followUpAt" type="date" defaultValue={toDateInput(inquiry?.followUpAt)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Notes / conversation</Label>
            <Textarea name="notes" rows={4} defaultValue={inquiry?.notes ?? ""} />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Save" : "Update"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
