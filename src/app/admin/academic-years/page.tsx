import { PlusIcon, CalendarIcon } from "lucide-react";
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
import { listAcademicYears } from "@/server/academic-year/service";
import { formatDate } from "@/lib/format";
import { AcademicYearForm } from "./academic-year-form";
import { YearRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function AcademicYearsPage() {
  const years = await listAcademicYears();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic years"
        description="Create yearly cohorts. The active year scopes attendance, fees, exams, and enrollments."
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "Academic years" }]}
        actions={
          <AcademicYearForm
            mode="create"
            trigger={
              <Button>
                <PlusIcon className="size-4" />
                New academic year
              </Button>
            }
          />
        }
      />

      {years.length === 0 ? (
        <EmptyState
          icon={CalendarIcon}
          title="No academic years yet"
          description="Create your first year to start onboarding students and classes."
          action={
            <AcademicYearForm
              mode="create"
              trigger={
                <Button>
                  <PlusIcon className="size-4" />
                  New academic year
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
                <TableHead>Starts</TableHead>
                <TableHead>Ends</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {years.map((year) => (
                <TableRow key={year.id}>
                  <TableCell className="font-medium">{year.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(year.startDate)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(year.endDate)}
                  </TableCell>
                  <TableCell>
                    {year.isActive ? (
                      <Badge>Active</Badge>
                    ) : (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <YearRowActions year={year} />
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
