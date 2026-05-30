"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter,
  SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  createBankAccountAction,
  updateBankAccountAction,
  type ActionResult,
} from "./actions";

type Bank = {
  id: string;
  accountHolderName: string;
  accountNumber: string;
  bankName: string;
  branch: string | null;
  ifsc: string | null;
  isPrimary: boolean;
  notes: string | null;
};

export function BankAccountForm({
  mode,
  staffId,
  account,
  trigger,
}: {
  mode: "create" | "edit";
  staffId: string;
  account?: Bank;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [isPrimary, setIsPrimary] = useState<boolean>(account?.isPrimary ?? false);

  function handleSubmit(formData: FormData) {
    formData.set("staffId", staffId);
    formData.set("isPrimary", isPrimary ? "true" : "false");
    startTransition(async () => {
      let r: ActionResult;
      if (mode === "create") r = await createBankAccountAction(formData);
      else if (account) r = await updateBankAccountAction(account.id, formData);
      else r = { ok: false, error: "Missing record" };
      if (r.ok) {
        toast.success(mode === "create" ? "Bank account added" : "Updated");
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
            <SheetTitle>{mode === "create" ? "New bank account" : "Edit bank account"}</SheetTitle>
            <SheetDescription>
              Used for payroll disbursement. Marking primary unsets any other primary.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="accountHolderName">Account holder name</Label>
              <Input id="accountHolderName" name="accountHolderName" defaultValue={account?.accountHolderName ?? ""} required maxLength={120} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bankName">Bank name</Label>
              <Input id="bankName" name="bankName" defaultValue={account?.bankName ?? ""} required maxLength={120} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="accountNumber">Account number</Label>
                <Input id="accountNumber" name="accountNumber" defaultValue={account?.accountNumber ?? ""} required maxLength={40} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ifsc">IFSC</Label>
                <Input id="ifsc" name="ifsc" defaultValue={account?.ifsc ?? ""} maxLength={11} style={{ textTransform: "uppercase" }} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="branch">Branch</Label>
              <Input id="branch" name="branch" defaultValue={account?.branch ?? ""} maxLength={120} />
            </div>
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
              <Switch checked={isPrimary} onCheckedChange={setIsPrimary} id="isPrimary" />
              <Label htmlFor="isPrimary" className="cursor-pointer text-sm">
                Primary account (payroll target)
              </Label>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" defaultValue={account?.notes ?? ""} maxLength={300} rows={2} />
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
