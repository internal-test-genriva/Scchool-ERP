"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PhotoUpload } from "@/components/photo-upload";
import {
  createStudentAction,
  updateStudentAction,
  type ActionResult,
} from "./actions";

type SectionOption = {
  id: string;
  label: string;
};

export type StudentFormValues = {
  id?: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  gender?: string | null;
  dob?: Date | string | null;
  bloodGroup?: string | null;
  phone?: string | null;
  address?: string | null;
  photoUrl?: string | null;
  rollNo?: string | null;
  status?: string;
  currentSectionId?: string | null;
};

const UNASSIGNED = "__unassigned__";

function toDateInput(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function StudentForm({
  mode,
  student,
  sections,
  trigger,
}: {
  mode: "create" | "edit";
  student?: StudentFormValues;
  sections: SectionOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [gender, setGender] = useState<string>(student?.gender ?? "");
  const [status, setStatus] = useState<string>(student?.status ?? "ACTIVE");
  const [sectionId, setSectionId] = useState<string>(
    student?.currentSectionId ?? UNASSIGNED,
  );

  function handleSubmit(formData: FormData) {
    if (gender) formData.set("gender", gender);
    else formData.delete("gender");
    if (mode === "edit") formData.set("status", status);
    formData.set("sectionId", sectionId === UNASSIGNED ? "" : sectionId);

    startTransition(async () => {
      let result: ActionResult;
      if (mode === "create") result = await createStudentAction(formData);
      else if (student?.id) result = await updateStudentAction(student.id, formData);
      else result = { ok: false, error: "Missing record" };

      if (result.ok) {
        toast.success(mode === "create" ? "Student added" : "Changes saved");
        setOpen(false);
        if (mode === "create" && "id" in result && result.id) {
          router.push(`/admin/students/${result.id}`);
        }
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-xl">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>
              {mode === "create" ? "Add student" : "Edit student"}
            </SheetTitle>
            <SheetDescription>
              {mode === "create"
                ? "An admission number is generated automatically. The default password is the admission number (lowercase)."
                : "Update profile information. Promotion / section moves happen via enrollment."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">First name</Label>
                <Input id="firstName" name="firstName" defaultValue={student?.firstName ?? ""} required maxLength={60} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Last name</Label>
                <Input id="lastName" name="lastName" defaultValue={student?.lastName ?? ""} required maxLength={60} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="dob">Date of birth</Label>
                <Input id="dob" name="dob" type="date" defaultValue={toDateInput(student?.dob)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gender">Gender</Label>
                <Select value={gender} onValueChange={(v) => setGender(v ?? "")}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Male</SelectItem>
                    <SelectItem value="FEMALE">Female</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bloodGroup">Blood group</Label>
                <Input id="bloodGroup" name="bloodGroup" defaultValue={student?.bloodGroup ?? ""} maxLength={5} placeholder="A+" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rollNo">Roll number</Label>
                <Input id="rollNo" name="rollNo" defaultValue={student?.rollNo ?? ""} maxLength={20} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email (optional)</Label>
              <Input id="email" name="email" type="email" defaultValue={student?.email ?? ""} placeholder="auto-generated if blank" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={student?.phone ?? ""} maxLength={20} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Address</Label>
              <Textarea id="address" name="address" defaultValue={student?.address ?? ""} maxLength={500} rows={3} />
            </div>

            <PhotoUpload
              name="photoUrl"
              label="Photo"
              initialUrl={student?.photoUrl}
              fallbackText={`${student?.firstName ?? "S"} ${student?.lastName ?? ""}`}
            />

            <div className="space-y-1.5">
              <Label htmlFor="sectionId">
                {mode === "create" ? "Assign to section (active year)" : "Section (active year)"}
              </Label>
              <Select value={sectionId} onValueChange={(v) => setSectionId(v ?? UNASSIGNED)}>
                <SelectTrigger>
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                  {sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {mode === "edit" ? (
              <div className="space-y-1.5">
                <Label htmlFor="status">Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v ?? "ACTIVE")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="ALUMNI">Alumni</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Add student" : "Save changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
