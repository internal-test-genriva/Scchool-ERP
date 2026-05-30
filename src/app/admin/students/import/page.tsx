import Link from "next/link";
import { DownloadIcon, UploadCloudIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ImportClient } from "./import-client";
import { sampleCsvHeaders } from "@/server/student-import/service";

export const dynamic = "force-dynamic";

export default function StudentImportPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Bulk import students"
        description="Upload a CSV to create many students at once. Validation preview, duplicate detection, transactional commit."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Bulk import" },
        ]}
        actions={
          <Button variant="outline" asChild>
            <Link href="/admin/students">Back to list</Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold">Step 1 — Download CSV template</h3>
              <p className="text-xs text-muted-foreground">
                {sampleCsvHeaders.length} columns. Required: <span className="font-medium">firstName, lastName</span>.
                Use <span className="font-mono">className</span> + <span className="font-mono">sectionName</span> to
                auto-enrol into the active academic year.
              </p>
            </div>
            <Button asChild>
              <Link href="/api/students/template" download>
                <DownloadIcon className="size-4" />
                Download template
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <UploadCloudIcon className="size-4" /> Step 2 — Upload + preview
            </h3>
            <p className="text-xs text-muted-foreground">
              Upload the CSV. Each row is validated independently. You can review errors and warnings before
              committing. Commit creates User + Student + Enrollment rows in transactions.
            </p>
          </div>
          <ImportClient />
        </CardContent>
      </Card>
    </div>
  );
}
