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
import { Textarea } from "@/components/ui/textarea";
import {
  createDepartmentAction,
  updateDepartmentAction,
  type ActionResult,
} from "./actions";

type Department = {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  headId?: string | null;
};

type StaffOption = { id: string; firstName: string; lastName: string; employeeNo: string };

const NONE = "__none__";

export function DepartmentForm({
  mode,
  department,
  staff,
  trigger,
}: {
  mode: "create" | "edit";
  department?: Department;
  staff: StaffOption[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [headId, setHeadId] = useState<string>(department?.headId ?? NONE);

  function handleSubmit(formData: FormData) {
    formData.set("headId", headId === NONE ? "" : headId);
    startTransition(async () => {
      let result: ActionResult;
      if (mode === "create") result = await createDepartmentAction(formData);
      else if (department) result = await updateDepartmentAction(department.id, formData);
      else result = { ok: false, error: "Missing record" };

      if (result.ok) {
        toast.success(mode === "create" ? "Department created" : "Department updated");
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
              {mode === "create" ? "New department" : "Edit department"}
            </SheetTitle>
            <SheetDescription>
              Departments group staff for org structure, reporting, and payroll buckets.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                defaultValue={department?.name ?? ""}
                placeholder="Mathematics"
                required
                maxLength={80}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="code">Code</Label>
              <Input
                id="code"
                name="code"
                defaultValue={department?.code ?? ""}
                placeholder="MATH"
                required
                maxLength={16}
                style={{ textTransform: "uppercase" }}
              />
              <p className="text-xs text-muted-foreground">
                Short, unique. Uppercase letters, numbers, '-' or '_'.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={department?.description ?? ""}
                rows={3}
                maxLength={500}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="headId">Head of department</Label>
              <Select value={headId} onValueChange={(v) => setHeadId(v ?? NONE)}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None</SelectItem>
                  {staff.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.firstName} {s.lastName}
                      <span className="ml-1 text-xs text-muted-foreground">
                        · {s.employeeNo}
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
