"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter,
  SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  createFamilyMemberAction,
  updateFamilyMemberAction,
  type ActionResult,
} from "./actions";

const RELATIONS = [
  "Father", "Mother", "Spouse", "Son", "Daughter",
  "Brother", "Sister", "Guardian", "Other",
];

type FM = {
  id: string;
  name: string;
  relation: string;
  dob: Date | string | null;
  occupation: string | null;
  phone: string | null;
  isDependent: boolean;
  isEmergencyContact: boolean;
  notes: string | null;
};

function toDateInput(d?: Date | string | null) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function FamilyMemberForm({
  mode,
  staffId,
  member,
  trigger,
}: {
  mode: "create" | "edit";
  staffId: string;
  member?: FM;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [relation, setRelation] = useState<string>(member?.relation ?? "Father");
  const [isDependent, setIsDependent] = useState<boolean>(member?.isDependent ?? false);
  const [isEmergency, setIsEmergency] = useState<boolean>(member?.isEmergencyContact ?? false);

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("relation", relation);
    formData.set("isDependent", isDependent ? "true" : "false");
    formData.set("isEmergencyContact", isEmergency ? "true" : "false");
    startTransition(async () => {
      let r: ActionResult;
      if (mode === "create") r = await createFamilyMemberAction(formData);
      else if (member) r = await updateFamilyMemberAction(member.id, formData);
      else r = { ok: false, error: "Missing record" };
      if (r.ok) {
        toast.success(mode === "create" ? "Family member added" : "Updated");
        setOpen(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{mode === "create" ? "New family member" : "Edit family member"}</SheetTitle>
            <SheetDescription>Capture relations, dependants, emergency contacts.</SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={member?.name ?? ""} required maxLength={120} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Relation</Label>
                <Select value={relation} onValueChange={(v) => v && setRelation(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RELATIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dob">Date of birth</Label>
                <Input id="dob" name="dob" type="date" defaultValue={toDateInput(member?.dob)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="occupation">Occupation</Label>
                <Input id="occupation" name="occupation" defaultValue={member?.occupation ?? ""} maxLength={120} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={member?.phone ?? ""} maxLength={20} />
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
              <Switch checked={isDependent} onCheckedChange={setIsDependent} id="isDependent" />
              <Label htmlFor="isDependent" className="cursor-pointer text-sm">Dependent</Label>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
              <Switch checked={isEmergency} onCheckedChange={setIsEmergency} id="isEmergency" />
              <Label htmlFor="isEmergency" className="cursor-pointer text-sm">Emergency contact</Label>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" defaultValue={member?.notes ?? ""} rows={2} maxLength={300} />
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Add" : "Save"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
