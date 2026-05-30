import { WalletIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Fees"
      description="Dues and payment history."
      crumbs={[{ href: "/student", label: "Student" }, { label: "Fees" }]}
      icon={WalletIcon}
      phase="Phase 3"
    />
  );
}
