"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { SendIcon } from "lucide-react";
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
import { sendCommunicationAction } from "./actions";
import type { SectionBrief } from "@/server/class-section/service";

const NONE = "__none__";

export function CommunicationForm({
  sections, classes,
}: { sections: SectionBrief[]; classes: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [channel, setChannel] = useState("INAPP");
  const [audience, setAudience] = useState("BOTH");
  const [targetMode, setTargetMode] = useState<"ALL" | "CLASS" | "SECTION">("ALL");
  const [classId, setClassId] = useState(NONE);
  const [sectionId, setSectionId] = useState(NONE);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      toast.error("Subject + body required");
      return;
    }
    const fd = new FormData();
    fd.set("subject", subject);
    fd.set("body", body);
    fd.set("channel", channel);
    fd.set("audience", audience);
    if (targetMode === "CLASS" && classId !== NONE) fd.set("classId", classId);
    if (targetMode === "SECTION" && sectionId !== NONE) fd.set("sectionId", sectionId);

    startTransition(async () => {
      const r = await sendCommunicationAction(fd);
      if (r.ok) {
        toast.success(`Sent to ${r.recipients} recipient${r.recipients === 1 ? "" : "s"}`);
        setOpen(false);
        setSubject(""); setBody("");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button><SendIcon className="size-4" />New message</Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Send message</SheetTitle>
          <SheetDescription>Targets are resolved at send time to student / parent user accounts.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Subject</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Message</Label>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Channel</Label>
              <Select value={channel} onValueChange={(v) => setChannel(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="INAPP">In-app</SelectItem>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="SMS">SMS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select value={audience} onValueChange={(v) => setAudience(v ?? "")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="STUDENT">Student only</SelectItem>
                  <SelectItem value="PARENT">Parent only</SelectItem>
                  <SelectItem value="BOTH">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Target</Label>
            <Select value={targetMode} onValueChange={(v) => setTargetMode(v as typeof targetMode)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All students</SelectItem>
                <SelectItem value="CLASS">Specific class</SelectItem>
                <SelectItem value="SECTION">Specific section</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {targetMode === "CLASS" ? (
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(v) => setClassId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          {targetMode === "SECTION" ? (
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select value={sectionId} onValueChange={(v) => setSectionId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                <SelectContent>
                  {sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {channel !== "INAPP" ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
              ⚠ Email / SMS will be queued but not actually delivered until the email/SMS provider is wired.
            </p>
          ) : null}

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
