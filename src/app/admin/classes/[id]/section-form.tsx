"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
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
import {
  createSectionAction,
  updateSectionAction,
  type ActionResult,
} from "./actions";

type Teacher = {
  id: string;
  firstName: string;
  lastName: string;
  employeeNo: string;
};

type Section = {
  id: string;
  name: string;
  capacity: number;
  classTeacherId: string | null;
};

const UNASSIGNED = "__unassigned__";

export function SectionForm({
  mode,
  classId,
  academicYearId,
  section,
  teachers,
  trigger,
}: {
  mode: "create" | "edit";
  classId: string;
  academicYearId: string;
  section?: Section;
  teachers: Teacher[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [teacherValue, setTeacherValue] = useState<string>(
    section?.classTeacherId ?? UNASSIGNED,
  );

  function handleSubmit(formData: FormData) {
    formData.set(
      "classTeacherId",
      teacherValue === UNASSIGNED ? "" : teacherValue,
    );
    startTransition(async () => {
      let result: ActionResult;
      if (mode === "create") {
        result = await createSectionAction(formData);
      } else if (section) {
        result = await updateSectionAction(section.id, formData);
      } else {
        result = { ok: false, error: "Missing record" };
      }
      if (result.ok) {
        toast.success(mode === "create" ? "Section created" : "Section updated");
        setOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>
              {mode === "create" ? "New section" : "Edit section"}
            </SheetTitle>
            <SheetDescription>
              Add a section (e.g. A, B, C) and assign a class teacher.
            </SheetDescription>
          </SheetHeader>

          <input type="hidden" name="classId" value={classId} />
          <input type="hidden" name="academicYearId" value={academicYearId} />

          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Section name</Label>
              <Input
                id="name"
                name="name"
                defaultValue={section?.name ?? ""}
                placeholder="A"
                required
                maxLength={20}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="capacity">Capacity</Label>
              <Input
                id="capacity"
                name="capacity"
                type="number"
                min={1}
                max={200}
                defaultValue={section?.capacity ?? 40}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="classTeacherId">Class teacher</Label>
              <Select value={teacherValue} onValueChange={(v) => setTeacherValue(v ?? UNASSIGNED)}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a teacher" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                  {teachers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.firstName} {t.lastName}{" "}
                      <span className="ml-1 text-xs text-muted-foreground">
                        · {t.employeeNo}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Create" : "Save changes"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
