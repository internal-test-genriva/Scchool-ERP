import { PlusIcon, BookOpenIcon } from "lucide-react";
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
import { listSubjectsWithCounts } from "@/server/subject/service";
import { SubjectForm } from "./subject-form";
import { SubjectRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function SubjectsPage() {
  const subjects = await listSubjectsWithCounts();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects"
        description="Subjects can be mapped to classes, taught by staff, and scheduled in exams."
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Subjects" }]}
        actions={
          <SubjectForm
            mode="create"
            trigger={
              <Button>
                <PlusIcon className="size-4" />
                Add subject
              </Button>
            }
          />
        }
      />

      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpenIcon}
          title="No subjects yet"
          description="Add subjects like Mathematics, English, or Hindi to start mapping them to classes."
          action={
            <SubjectForm
              mode="create"
              trigger={
                <Button>
                  <PlusIcon className="size-4" />
                  Add subject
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
                <TableHead>Code</TableHead>
                <TableHead>Classes</TableHead>
                <TableHead>Staff teaching</TableHead>
                <TableHead>Periods</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {subjects.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {s.code}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{s.classCount}</TableCell>
                  <TableCell className="text-muted-foreground">{s.staffCount}</TableCell>
                  <TableCell className="text-muted-foreground">{s.periodCount}</TableCell>
                  <TableCell className="text-right">
                    <SubjectRowActions
                      subject={{ id: s.id, name: s.name, code: s.code }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
