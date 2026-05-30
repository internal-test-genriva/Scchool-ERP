import { FileUpIcon, FileTextIcon, CheckCircleIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { listExamActivities } from "@/server/exam-activity/service";
import { UploadCsvForm } from "./upload-form";

export const dynamic = "force-dynamic";

export default async function ResultUploadPage() {
  const activities = await listExamActivities();
  return (
    <>
      <PageHeader
        title="Result Upload"
        description="Bulk import marks from a CSV file."
        crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/result", label: "Result" }, { label: "Result Upload" }]}
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Upload marks</CardTitle>
          </CardHeader>
          <CardContent>
            <UploadCsvForm
              activities={activities.map((a) => ({
                id: a.id, name: a.name, totalMarks: a.totalMarks,
                date: a.examDate.toISOString().slice(0, 10),
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">CSV format</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-[#6e655c]">Required columns (with header row):</p>
            <ul className="space-y-1">
              <li className="flex items-start gap-2">
                <Badge variant="outline" className="font-mono">admissionNo</Badge>
                <span className="text-xs text-[#6e655c]">Student admission number</span>
              </li>
              <li className="flex items-start gap-2">
                <Badge variant="outline" className="font-mono">marks</Badge>
                <span className="text-xs text-[#6e655c]">Marks obtained (number)</span>
              </li>
            </ul>
            <div className="rounded-lg border border-dashed border-black/10 bg-black/[.03] p-3 font-mono text-xs">
              admissionNo,marks<br />
              STU-001,87<br />
              STU-002,72<br />
              STU-003,55<br />
            </div>
            <p className="flex items-start gap-2 text-xs text-[#6e655c]">
              <CheckCircleIcon className="size-4 shrink-0 text-emerald-600" />
              Rows where the admission number isn't found will be skipped — you'll see the count.
            </p>
            <p className="flex items-start gap-2 text-xs text-[#6e655c]">
              <FileTextIcon className="size-4 shrink-0 text-[#6e655c]" />
              Existing entries are updated; new ones are created.
            </p>
            <a
              href="data:text/csv;charset=utf-8,admissionNo,marks%0ASTU-001,87%0ASTU-002,72%0A"
              download="marks-template.csv"
              className="inline-flex items-center gap-1.5 rounded-md border border-black/10 px-3 py-1.5 text-xs hover:bg-black/[.04]"
            >
              <FileUpIcon className="size-3.5" />Download template
            </a>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
