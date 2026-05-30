import { ActivityIcon, CheckCircleIcon, XCircleIcon, LinkIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listTypeOfExam, typeOfExamStats } from "@/server/type-of-exam/service";
import { TypeOfExamForm } from "./type-form";
import { TypeOfExamRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function TypeOfExamPage() {
  const [rows, stats] = await Promise.all([listTypeOfExam(), typeOfExamStats()]);

  return (
    <>
      <PageHeader
        title="Type Of Exam"
        description="Define the categories of exams your school conducts."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Type Of Exam" }]}
        actions={
          <TypeOfExamForm trigger={<Button><ActivityIcon className="size-4" />New type</Button>} />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total"           value={stats.total}           icon={ActivityIcon} />
        <StatCard label="Active"          value={stats.active}          icon={CheckCircleIcon} />
        <StatCard label="Inactive"        value={stats.inactive}        icon={XCircleIcon} />
        <StatCard label="With activities" value={stats.withActivities}  icon={LinkIcon} />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No exam types yet"
          description="Create types like Unit Test, Quarterly, Half-Yearly, Final."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead className="text-right">Weightage</TableHead>
                <TableHead className="text-right">Activities</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    {r.name}
                    {r.description ? <div className="text-xs text-[#6e655c]">{r.description}</div> : null}
                  </TableCell>
                  <TableCell><Badge variant="outline" className="font-mono">{r.code}</Badge></TableCell>
                  <TableCell className="text-right tabular-nums">{r.weightage.toFixed(2)}×</TableCell>
                  <TableCell className="text-right tabular-nums">{r._count.activities}</TableCell>
                  <TableCell>
                    {r.active
                      ? <Badge>Active</Badge>
                      : <Badge variant="outline">Inactive</Badge>}
                  </TableCell>
                  <TableCell>
                    <TypeOfExamRowActions row={{
                      id: r.id, name: r.name, code: r.code, description: r.description,
                      weightage: r.weightage, sortOrder: r.sortOrder, active: r.active,
                    }} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
