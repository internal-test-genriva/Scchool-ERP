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
import { Switch } from "@/components/ui/switch";
import { upsertRuleAction, type ActionResult } from "./actions";

type Rule = {
  maxYearly: number;
  maxConsecutive: number;
  minNoticeDays: number;
  carryForwardLimit: number;
  sandwichRule: boolean;
  autoApprove: boolean;
  restrictedDuringProbation: boolean;
  allowNegativeBalance: boolean;
};

export function RuleForm({
  leaveTypeId,
  leaveTypeName,
  rule,
  trigger,
}: {
  leaveTypeId: string;
  leaveTypeName: string;
  rule: Rule | null;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [sandwich, setSandwich] = useState<boolean>(rule?.sandwichRule ?? false);
  const [autoApprove, setAutoApprove] = useState<boolean>(rule?.autoApprove ?? false);
  const [probation, setProbation] = useState<boolean>(rule?.restrictedDuringProbation ?? false);
  const [allowNegative, setAllowNegative] = useState<boolean>(rule?.allowNegativeBalance ?? false);

  function handleSubmit(formData: FormData) {
    formData.set("leaveTypeId", leaveTypeId);
    formData.set("sandwichRule", sandwich ? "true" : "false");
    formData.set("autoApprove", autoApprove ? "true" : "false");
    formData.set("restrictedDuringProbation", probation ? "true" : "false");
    formData.set("allowNegativeBalance", allowNegative ? "true" : "false");

    startTransition(async () => {
      const r: ActionResult = await upsertRuleAction(formData);
      if (r.ok) {
        toast.success("Rule saved");
        setOpen(false);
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
            <SheetTitle>Rule for {leaveTypeName}</SheetTitle>
            <SheetDescription>
              Yearly cap, consecutive limit, notice, carry-forward, plus advanced flags.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="maxYearly">Max per year</Label>
                <Input id="maxYearly" name="maxYearly" type="number" min={0} max={365} defaultValue={rule?.maxYearly ?? 12} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="maxConsecutive">Max consecutive</Label>
                <Input id="maxConsecutive" name="maxConsecutive" type="number" min={1} max={365} defaultValue={rule?.maxConsecutive ?? 7} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="minNoticeDays">Min notice (days)</Label>
                <Input id="minNoticeDays" name="minNoticeDays" type="number" min={0} max={60} defaultValue={rule?.minNoticeDays ?? 0} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="carryForwardLimit">Carry-forward limit</Label>
                <Input id="carryForwardLimit" name="carryForwardLimit" type="number" min={0} max={365} defaultValue={rule?.carryForwardLimit ?? 0} />
              </div>
            </div>

            <Flag
              id="sandwichRule"
              label="Sandwich rule"
              hint="Count weekends/Sundays between leave days as leave too."
              checked={sandwich}
              onChange={setSandwich}
            />
            <Flag
              id="autoApprove"
              label="Auto-approve"
              hint="Approve immediately when applied — no admin action needed."
              checked={autoApprove}
              onChange={setAutoApprove}
            />
            <Flag
              id="restrictedDuringProbation"
              label="Restricted during probation"
              hint="Staff whose probation hasn't ended can't apply."
              checked={probation}
              onChange={setProbation}
            />
            <Flag
              id="allowNegativeBalance"
              label="Allow negative balance"
              hint="Let staff apply even when their available balance hits zero."
              checked={allowNegative}
              onChange={setAllowNegative}
            />
          </div>

          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save rule"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function Flag({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-border bg-muted/30 px-3 py-2.5">
      <Switch checked={checked} onCheckedChange={onChange} id={id} />
      <div className="flex-1">
        <Label htmlFor={id} className="cursor-pointer text-sm">
          {label}
        </Label>
        {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}
