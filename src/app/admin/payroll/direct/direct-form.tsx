"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ZapIcon } from "lucide-react";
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
import { createDirectPaymentAction } from "./actions";

type StaffOpt = { id: string; firstName: string; lastName: string; employeeNo: string };

export function DirectPaymentForm({ staff }: { staff: StaffOpt[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [staffId, setStaffId] = useState("");
  const [reason, setReason] = useState("ADVANCE");
  const [method, setMethod] = useState("BANK_TRANSFER");
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [amountRupees, setAmountRupees] = useState("");
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!staffId) { toast.error("Pick a staff member"); return; }
    const fd = new FormData();
    fd.set("staffId", staffId);
    fd.set("reason", reason);
    fd.set("method", method);
    fd.set("paidAt", paidAt);
    fd.set("amountRupees", amountRupees);
    fd.set("reference", reference);
    fd.set("description", description);
    startTransition(async () => {
      const r = await createDirectPaymentAction(fd);
      if (r.ok) {
        toast.success("Direct payment recorded");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button><ZapIcon className="size-4" />New direct payment</Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>New direct payment</SheetTitle>
          <SheetDescription>
            Pay outside the regular payroll cycle — advances, bonuses, reimbursements. Logged for audit + reports.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>Staff member</Label>
            <Select value={staffId} onValueChange={(v) => setStaffId(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Select staff" /></SelectTrigger>
              <SelectContent>
                {staff.slice(0, 1500).map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.firstName} {s.lastName} · {s.employeeNo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <Select value={reason} onValueChange={(v) => setReason(v ?? "ADVANCE")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADVANCE">Salary advance</SelectItem>
                  <SelectItem value="REIMBURSEMENT">Reimbursement</SelectItem>
                  <SelectItem value="BONUS">Bonus</SelectItem>
                  <SelectItem value="FESTIVAL_BONUS">Festival bonus</SelectItem>
                  <SelectItem value="ARREARS">Arrears</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Method</Label>
              <Select value={method} onValueChange={(v) => setMethod(v ?? "BANK_TRANSFER")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="BANK_TRANSFER">Bank transfer</SelectItem>
                  <SelectItem value="ONLINE">Online</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Amount (₹)</Label>
              <Input
                type="number"
                min={1}
                step={100}
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Paid on</Label>
              <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Reference</Label>
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Cheque no / UPI ref / txn id"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Record payment"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
