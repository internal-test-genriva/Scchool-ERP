import { type LucideIcon } from "lucide-react";
import { PageHeader, type Crumb } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export function ComingSoon({
  title,
  description,
  crumbs,
  icon,
  phase,
  details,
}: {
  title: string;
  description?: string;
  crumbs?: Crumb[];
  icon: LucideIcon;
  phase: string;
  details?: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} crumbs={crumbs} />
      <EmptyState
        icon={icon}
        title={`${title} arrives in ${phase}`}
        description={
          details ??
          "This module is on the roadmap. The data model, route, and navigation are already in place — the UI lands in a later phase."
        }
      />
    </div>
  );
}
