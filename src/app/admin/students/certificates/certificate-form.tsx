"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PlusIcon, SparklesIcon } from "lucide-react";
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
import { createCertificateAction, previewTemplateAction } from "./actions";

type StudentOpt = { id: string; firstName: string; lastName: string; admissionNo: string };

export function CertificateForm({ students }: { students: StudentOpt[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [studentId, setStudentId] = useState("");
  const [kind, setKind] = useState<"BONAFIDE" | "TRANSFER" | "CHARACTER" | "LEAVING" | "CONDUCT" | "OTHER">("BONAFIDE");
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [purpose, setPurpose] = useState("");
  const [issuedBy, setIssuedBy] = useState("");
  const [body, setBody] = useState("");

  function loadTemplate() {
    if (!studentId) { toast.error("Pick a student first"); return; }
    if (kind === "LEAVING" || kind === "CONDUCT" || kind === "OTHER") {
      toast.message("No auto-template for this kind — type your own body.");
      return;
    }
    startTransition(async () => {
      const r = await previewTemplateAction(studentId, kind as "BONAFIDE" | "TRANSFER" | "CHARACTER", purpose);
      if (r.ok && r.body) {
        setBody(r.body);
      } else if (!r.ok) {
        toast.error(r.error);
      }
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) { toast.error("Pick a student"); return; }
    if (body.trim().length < 10) { toast.error("Certificate body too short"); return; }
    const fd = new FormData();
    fd.set("studentId", studentId);
    fd.set("kind", kind);
    fd.set("issueDate", issueDate);
    fd.set("purpose", purpose);
    fd.set("issuedBy", issuedBy);
    fd.set("body", body);
    startTransition(async () => {
      const r = await createCertificateAction(fd);
      if (r.ok) {
        toast.success("Certificate issued");
        setOpen(false);
        if (r.id) window.open(`/admin/students/certificates/${r.id}`, "_blank");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button><PlusIcon className="size-4" />New certificate</Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Issue certificate</SheetTitle>
          <SheetDescription>
            Pick student + kind, load template, edit if needed, then issue. A serial number is auto-generated.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Student</Label>
              <Select value={studentId} onValueChange={(v) => setStudentId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                <SelectContent>
                  {students.slice(0, 1500).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} · {s.admissionNo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Kind</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as typeof kind)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BONAFIDE">Bonafide</SelectItem>
                  <SelectItem value="TRANSFER">Transfer Certificate</SelectItem>
                  <SelectItem value="CHARACTER">Character certificate</SelectItem>
                  <SelectItem value="LEAVING">Leaving certificate</SelectItem>
                  <SelectItem value="CONDUCT">Conduct certificate</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Issue date</Label>
              <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Issued by</Label>
              <Input value={issuedBy} onChange={(e) => setIssuedBy(e.target.value)} placeholder="Principal name" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Purpose (optional)</Label>
            <Input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Passport, scholarship, etc." />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Body</Label>
              <Button type="button" size="sm" variant="outline" onClick={loadTemplate} disabled={pending}>
                <SparklesIcon className="size-3.5" /> Load template
              </Button>
            </div>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              placeholder="Click 'Load template' to fill from school + student fields, then edit."
            />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Issuing…" : "Issue & view"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
