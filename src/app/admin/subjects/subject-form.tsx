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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createSubjectAction,
  updateSubjectAction,
  type ActionResult,
} from "./actions";

type Subject = {
  id: string;
  name: string;
  code: string;
};

export function SubjectForm({
  mode,
  subject,
  trigger,
}: {
  mode: "create" | "edit";
  subject?: Subject;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      let result: ActionResult;
      if (mode === "create") result = await createSubjectAction(formData);
      else if (subject) result = await updateSubjectAction(subject.id, formData);
      else result = { ok: false, error: "Missing record" };

      if (result.ok) {
        toast.success(mode === "create" ? "Subject created" : "Subject updated");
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
              {mode === "create" ? "New subject" : "Edit subject"}
            </SheetTitle>
            <SheetDescription>
              Subjects are taught by staff and mapped to classes.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                defaultValue={subject?.name ?? ""}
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
                defaultValue={subject?.code ?? ""}
                placeholder="MATH"
                required
                maxLength={16}
                style={{ textTransform: "uppercase" }}
              />
              <p className="text-xs text-muted-foreground">
                Short, unique. Uppercase letters, numbers, '-' or '_'.
              </p>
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
