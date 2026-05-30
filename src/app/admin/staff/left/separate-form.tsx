"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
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
import { Checkbox } from "@/components/ui/checkbox";
import { separateAction } from "./actions";

const REASONS = [
  { value: "RESIGNATION",     label: "Resignation" },
  { value: "TERMINATION",     label: "Termination" },
  { value: "RETIREMENT",      label: "Retirement" },
  { value: "END_OF_CONTRACT", label: "End of contract" },
  { value: "OTHER",           label: "Other" },
];

const CHECKLIST = [
  { key: "returnedLaptop",    label: "Returned laptop" },
  { key: "returnedKeys",      label: "Returned keys / ID card" },
  { key: "returnedBooks",     label: "Returned library books / materials" },
  { key: "knowledgeTransfer", label: "Knowledge transfer completed" },
  { key: "exitInterview",     label: "Exit interview done" },
  { key: "duesCleared",       label: "Dues cleared (canteen / advances)" },
  { key: "accessRevoked",     label: "Email / system access revoked" },
];

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}

export function SeparateForm({
  staffId,
  staffName,
  trigger,
}: {
  staffId: string;
  staffName: string;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState<string>("RESIGNATION");
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  function toggle(key: string) {
    setChecked((p) => ({ ...p, [key]: !p[key] }));
  }

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("reason", reason);
    for (const item of CHECKLIST) {
      formData.set(`checklist.${item.key}`, checked[item.key] ? "true" : "false");
    }
    startTransition(async () => {
      const r = await separateAction(formData);
      if (r.ok) {
        toast.success(`${staffName} marked as separated`);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <form action={handleSubmit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>Separate {staffName}</SheetTitle>
            <SheetDescription>
              Record reason, date, final settlement amount, and exit checklist.
              The staff member becomes inactive — can be reactivated later.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Reason</Label>
                <Select value={reason} onValueChange={(v) => v && setReason(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {REASONS.map((r) => (
                      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="separationDate">Last working date</Label>
                <Input id="separationDate" name="separationDate" type="date" defaultValue={todayISO()} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="finalSettlement">Final settlement (₹)</Label>
              <Input id="finalSettlement" name="finalSettlement" type="number" min={0} step="0.01" defaultValue={0} />
              <p className="text-xs text-muted-foreground">
                Final dues / gratuity / leave encashment. For record only — no payroll row created.
              </p>
            </div>

            <div className="space-y-3 rounded-md border border-border bg-muted/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Exit checklist
              </p>
              {CHECKLIST.map((item) => (
                <div key={item.key} className="flex items-start gap-2.5">
                  <Checkbox
                    id={`chk-${item.key}`}
                    checked={!!checked[item.key]}
                    onCheckedChange={() => toggle(item.key)}
                  />
                  <Label htmlFor={`chk-${item.key}`} className="cursor-pointer text-sm font-normal">
                    {item.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending} className="bg-destructive text-white hover:bg-destructive/90">
              {pending ? "Working…" : "Separate"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
