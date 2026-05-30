import { ClipboardCheckIcon, WalletIcon, BellIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";

export default function ParentDashboard() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Your child"
        description="Attendance, fees, marks, and what's happening at school."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Attendance this month" value="—" icon={ClipboardCheckIcon} />
        <StatCard label="Fees due" value="—" icon={WalletIcon} />
        <StatCard label="Unread notices" value="—" icon={BellIcon} />
      </div>

      <EmptyState
        title="Your portal is being built"
        description="Attendance, fees, marks, and notices for your child will appear here once those modules ship."
      />
    </div>
  );
}
