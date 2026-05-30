import Link from "next/link";
import { BookOpenIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { listAllWithCounts } from "@/server/student-subject/service";

export const dynamic = "force-dynamic";

export default async function StudentSubjectsPage() {
  const rows = await listAllWithCounts();

  return (
    <>
      <PageHeader
        title="Student subjects"
        description="Which students have opted into which elective/optional subjects."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Subjects" },
        ]}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={BookOpenIcon}
          title="No subjects yet"
          description="Create subjects from the Academics → Subjects page."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((s) => (
            <Link key={s.id} href={`/admin/students/subjects/${s.id}`}>
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.code}</p>
                    </div>
                    <Badge variant="secondary">{s.optedCount}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {s.optedCount} student{s.optedCount === 1 ? "" : "s"} opted
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
