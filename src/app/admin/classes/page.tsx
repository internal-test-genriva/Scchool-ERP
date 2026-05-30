import Link from "next/link";
import { SchoolIcon, ChevronRightIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { listClassesWithCounts } from "@/server/class-section/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";

export const dynamic = "force-dynamic";

export default async function ClassesPage() {
  const activeYear = await getActiveAcademicYear();
  const classes = await listClassesWithCounts(activeYear?.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classes & sections"
        description={
          activeYear
            ? `Manage sections for the active year (${activeYear.name}).`
            : "Set an active academic year to manage sections."
        }
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Classes" }]}
      />

      {!activeYear ? (
        <EmptyState
          icon={SchoolIcon}
          title="No active academic year"
          description="Set an active year first, then come back to add sections."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <Link key={c.id} href={`/admin/classes/${c.id}`} className="group">
              <Card className="transition-colors group-hover:border-foreground/20">
                <CardContent className="flex items-center justify-between p-5">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Class
                    </p>
                    <p className="mt-1 text-lg font-semibold tracking-tight">
                      {c.name}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <Badge variant="secondary">
                        {c.sectionsThisYear} section{c.sectionsThisYear === 1 ? "" : "s"}
                      </Badge>
                      <Badge variant="outline">
                        {c.studentsThisYear} student{c.studentsThisYear === 1 ? "" : "s"}
                      </Badge>
                    </div>
                  </div>
                  <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
