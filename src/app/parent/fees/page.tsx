import { WalletIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Fees & payments"
      description="Dues, pay online, download receipts."
      crumbs={[{ href: "/parent", label: "Parent" }, { label: "Fees" }]}
      icon={WalletIcon}
      phase="Phase 3"
    />
  );
}
