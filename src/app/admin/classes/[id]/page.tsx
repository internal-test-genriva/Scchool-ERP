import { notFound } from "next/navigation";
import { PlusIcon, SchoolIcon, UsersIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getClass,
  listSectionsForClass,
  listTeachersBrief,
} from "@/server/class-section/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { SectionForm } from "./section-form";
import { SectionRowActions } from "./section-row-actions";

export const dynamic = "force-dynamic";

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [classRow, activeYear, teachers] = await Promise.all([
    getClass(id),
    getActiveAcademicYear(),
    listTeachersBrief(),
  ]);
  if (!classRow) notFound();

  const sections = activeYear
    ? await listSectionsForClass(id, activeYear.id)
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={classRow.name}
        description={
          activeYear
            ? `Sections for ${activeYear.name}.`
            : "No active academic year set."
        }
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/classes", label: "Classes" },
          { label: classRow.name },
        ]}
        actions={
          activeYear ? (
            <SectionForm
              mode="create"
              classId={classRow.id}
              academicYearId={activeYear.id}
              teachers={teachers}
              trigger={
                <Button>
                  <PlusIcon className="size-4" />
                  Add section
                </Button>
              }
            />
          ) : null
        }
      />

      {!activeYear ? (
        <EmptyState
          icon={SchoolIcon}
          title="No active academic year"
          description="Go to Academic years and mark a year as active."
        />
      ) : sections.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title="No sections yet"
          description={`Add the first section for ${classRow.name} (${activeYear.name}).`}
          action={
            <SectionForm
              mode="create"
              classId={classRow.id}
              academicYearId={activeYear.id}
              teachers={teachers}
              trigger={
                <Button>
                  <PlusIcon className="size-4" />
                  Add section
                </Button>
              }
            />
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Name</TableHead>
                <TableHead>Class teacher</TableHead>
                <TableHead>Enrolled / capacity</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sections.map((s) => {
                const filled = s._count.enrollments;
                const pct = Math.round((filled / s.capacity) * 100);
                return (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {s.classTeacher
                        ? `${s.classTeacher.firstName} ${s.classTeacher.lastName}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-sm">
                          {filled} / {s.capacity}
                        </span>
                        <Badge variant={pct >= 90 ? "destructive" : "secondary"}>
                          {pct}%
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <SectionRowActions
                        classId={classRow.id}
                        academicYearId={activeYear.id}
                        section={{
                          id: s.id,
                          name: s.name,
                          capacity: s.capacity,
                          classTeacherId: s.classTeacherId,
                        }}
                        teachers={teachers}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
