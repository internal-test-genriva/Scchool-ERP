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
import { MultiSelectChips } from "@/components/multi-select-chips";
import { PhotoUpload } from "@/components/photo-upload";
import {
  createStaffAction,
  updateStaffAction,
  type ActionResult,
} from "./actions";

type SubjectOption = { id: string; name: string; code: string };
type DepartmentOption = { id: string; name: string; code: string };

export type StaffFormValues = {
  id?: string;
  title?: string | null;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  displayName?: string | null;
  designation: string;
  email?: string | null;
  phone?: string | null;
  phone2?: string | null;
  joinDate?: Date | string | null;
  resignationDate?: Date | string | null;
  leftDate?: Date | string | null;
  qualifications?: string | null;
  photoUrl?: string | null;
  status?: string;
  subjectIds?: string[];
  departmentId?: string | null;
  basicSalaryPaise?: number;
  hraPaise?: number;
  allowancesPaise?: number;
  // Personal
  dob?: Date | string | null;
  gender?: string | null;
  birthPlace?: string | null;
  bloodGroup?: string | null;
  motherTongue?: string | null;
  religion?: string | null;
  nationality?: string | null;
  address?: string | null;
  fatherName?: string | null;
  motherName?: string | null;
  spouseName?: string | null;
  // Statutory
  pan?: string | null;
  aadhaar?: string | null;
  uan?: string | null;
  epfNumber?: string | null;
  esiNumber?: string | null;
  professionalTaxBracket?: string | null;
};

const UNASSIGNED = "__none__";

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      {children}
    </div>
  );
}

function toDateInput(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

function paiseToRupees(p?: number) {
  return p ? String(p / 100) : "";
}

export function StaffForm({
  mode,
  staff,
  subjects,
  departments,
  trigger,
}: {
  mode: "create" | "edit";
  staff?: StaffFormValues;
  subjects: SubjectOption[];
  departments: DepartmentOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<string>(staff?.status ?? "ACTIVE");
  const [subjectIds, setSubjectIds] = useState<string[]>(staff?.subjectIds ?? []);
  const [departmentId, setDepartmentId] = useState<string>(
    staff?.departmentId ?? UNASSIGNED,
  );

  function handleSubmit(formData: FormData) {
    if (mode === "edit") formData.set("status", status);
    formData.set("departmentId", departmentId === UNASSIGNED ? "" : departmentId);

    startTransition(async () => {
      let result: ActionResult;
      if (mode === "create") result = await createStaffAction(formData);
      else if (staff?.id) result = await updateStaffAction(staff.id, formData);
      else result = { ok: false, error: "Missing record" };

      if (result.ok) {
        toast.success(mode === "create" ? "Staff added" : "Changes saved");
        setOpen(false);
        if (mode === "create" && "id" in result && result.id) {
          router.push(`/admin/staff/${result.id}`);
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
            <SheetTitle>{mode === "create" ? "Add staff" : "Edit staff"}</SheetTitle>
            <SheetDescription>
              {mode === "create"
                ? "An employee number is generated automatically. The default password is the employee number (lowercase)."
                : "Update profile, designation, department, salary, and subject assignments."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
            <FormSection title="Identity">
              <div className="grid grid-cols-[80px_1fr] gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="title">Title</Label>
                  <Input id="title" name="title" defaultValue={staff?.title ?? ""} maxLength={20} placeholder="Mr" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="displayName">Display name</Label>
                  <Input id="displayName" name="displayName" defaultValue={staff?.displayName ?? ""} maxLength={120} placeholder="As shown to public" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="firstName">First name</Label>
                  <Input id="firstName" name="firstName" defaultValue={staff?.firstName ?? ""} required maxLength={60} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="middleName">Middle name</Label>
                  <Input id="middleName" name="middleName" defaultValue={staff?.middleName ?? ""} maxLength={60} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lastName">Last name</Label>
                  <Input id="lastName" name="lastName" defaultValue={staff?.lastName ?? ""} required maxLength={60} />
                </div>
              </div>

              <PhotoUpload
                name="photoUrl"
                label="Photo"
                initialUrl={staff?.photoUrl}
                fallbackText={`${staff?.firstName ?? "S"} ${staff?.lastName ?? ""}`}
              />
            </FormSection>

            <FormSection title="Employment">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="designation">Designation</Label>
                  <Input id="designation" name="designation" defaultValue={staff?.designation ?? ""} required maxLength={60} placeholder="Math Teacher, Principal…" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="departmentId">Department</Label>
                  <Select value={departmentId} onValueChange={(v) => setDepartmentId(v ?? UNASSIGNED)}>
                    <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                      {departments.map((d) => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="joinDate">Join date</Label>
                  <Input id="joinDate" name="joinDate" type="date" defaultValue={toDateInput(staff?.joinDate)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="resignationDate">Resignation</Label>
                  <Input id="resignationDate" name="resignationDate" type="date" defaultValue={toDateInput(staff?.resignationDate)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="leftDate">Left</Label>
                  <Input id="leftDate" name="leftDate" type="date" defaultValue={toDateInput(staff?.leftDate)} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="qualifications">Qualifications summary</Label>
                <Textarea id="qualifications" name="qualifications" defaultValue={staff?.qualifications ?? ""} rows={2} maxLength={500} placeholder="M.Sc. Mathematics, B.Ed." />
                <p className="text-xs text-muted-foreground">Quick summary — manage detailed degrees in the Qualifications tab.</p>
              </div>
            </FormSection>

            <FormSection title="Contact">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" defaultValue={staff?.email ?? ""} placeholder="auto-generated if blank" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Mobile number</Label>
                  <Input id="phone" name="phone" defaultValue={staff?.phone ?? ""} maxLength={20} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="phone2">Alternate phone</Label>
                  <Input id="phone2" name="phone2" defaultValue={staff?.phone2 ?? ""} maxLength={20} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="birthPlace">Birth place</Label>
                  <Input id="birthPlace" name="birthPlace" defaultValue={staff?.birthPlace ?? ""} maxLength={120} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="address">Address</Label>
                <Textarea id="address" name="address" defaultValue={staff?.address ?? ""} rows={2} maxLength={500} />
              </div>
            </FormSection>

            <FormSection title="Personal">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dob">Date of birth</Label>
                  <Input id="dob" name="dob" type="date" defaultValue={toDateInput(staff?.dob)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gender">Gender</Label>
                  <select
                    id="gender"
                    name="gender"
                    defaultValue={staff?.gender ?? ""}
                    className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                  >
                    <option value="">—</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="bloodGroup">Blood group</Label>
                  <Input id="bloodGroup" name="bloodGroup" defaultValue={staff?.bloodGroup ?? ""} maxLength={8} placeholder="O+" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="motherTongue">Mother tongue</Label>
                  <Input id="motherTongue" name="motherTongue" defaultValue={staff?.motherTongue ?? ""} maxLength={40} placeholder="Hindi" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="religion">Religion</Label>
                  <Input id="religion" name="religion" defaultValue={staff?.religion ?? ""} maxLength={40} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="nationality">Nationality</Label>
                  <Input id="nationality" name="nationality" defaultValue={staff?.nationality ?? "Indian"} maxLength={40} />
                </div>
              </div>
            </FormSection>

            <FormSection title="Statutory / compliance">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pan">PAN</Label>
                  <Input id="pan" name="pan" defaultValue={staff?.pan ?? ""} maxLength={10} placeholder="AAAPL1234C" style={{ textTransform: "uppercase" }} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="aadhaar">Aadhaar</Label>
                  <Input id="aadhaar" name="aadhaar" defaultValue={staff?.aadhaar ?? ""} maxLength={12} placeholder="1234 5678 9012" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="uan">UAN (EPFO)</Label>
                  <Input id="uan" name="uan" defaultValue={staff?.uan ?? ""} maxLength={20} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="epfNumber">EPF number</Label>
                  <Input id="epfNumber" name="epfNumber" defaultValue={staff?.epfNumber ?? ""} maxLength={40} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="esiNumber">ESI number</Label>
                  <Input id="esiNumber" name="esiNumber" defaultValue={staff?.esiNumber ?? ""} maxLength={40} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="professionalTaxBracket">Professional tax bracket</Label>
                  <Input id="professionalTaxBracket" name="professionalTaxBracket" defaultValue={staff?.professionalTaxBracket ?? ""} maxLength={40} placeholder="₹200/month" />
                </div>
              </div>
            </FormSection>

            <FormSection title="Family (quick fields)">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="fatherName">Father</Label>
                  <Input id="fatherName" name="fatherName" defaultValue={staff?.fatherName ?? ""} maxLength={120} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="motherName">Mother</Label>
                  <Input id="motherName" name="motherName" defaultValue={staff?.motherName ?? ""} maxLength={120} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="spouseName">Spouse</Label>
                  <Input id="spouseName" name="spouseName" defaultValue={staff?.spouseName ?? ""} maxLength={120} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Full family records (with relation, DOB, occupation) live in the Family tab on the profile.
              </p>
            </FormSection>

            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Salary structure (₹ / month)
              </p>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="basicSalary">Basic</Label>
                  <Input
                    id="basicSalary"
                    name="basicSalary"
                    type="number"
                    min={0}
                    step="0.01"
                    defaultValue={paiseToRupees(staff?.basicSalaryPaise)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="hra">HRA</Label>
                  <Input
                    id="hra"
                    name="hra"
                    type="number"
                    min={0}
                    step="0.01"
                    defaultValue={paiseToRupees(staff?.hraPaise)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="allowances">Allowances</Label>
                  <Input
                    id="allowances"
                    name="allowances"
                    type="number"
                    min={0}
                    step="0.01"
                    defaultValue={paiseToRupees(staff?.allowancesPaise)}
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Subjects taught</Label>
              <MultiSelectChips
                name="subjectIds"
                value={subjectIds}
                onChange={setSubjectIds}
                options={subjects.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` }))}
                placeholder="Pick subjects"
              />
            </div>

            {mode === "edit" ? (
              <div className="space-y-1.5">
                <Label htmlFor="status">Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v ?? "ACTIVE")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="ON_LEAVE">On leave</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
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
              {pending ? "Saving…" : mode === "create" ? "Add staff" : "Save changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
