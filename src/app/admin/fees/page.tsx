import { ReceiptIndianRupeeIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Fees"
      description="Fee structures, invoices, payments, and receipts."
      crumbs={[{ href: "/admin", label: "Admin" }, { label: "Fees" }]}
      icon={ReceiptIndianRupeeIcon}
      phase="Phase 3"
      details="Define fee structures per class/year, generate term invoices in bulk, record offline payments, accept online via Razorpay/Stripe, defaulter reports, PDF receipts."
    />
  );
}
