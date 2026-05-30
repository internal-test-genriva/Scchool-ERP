import Link from "next/link";
import { DownloadIcon, UploadCloudIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ImportClient } from "./import-client";
import { staffSampleCsvHeaders } from "@/server/staff-import/service";

export const dynamic = "force-dynamic";

export default function StaffImportPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Bulk import staff"
        description="Upload a CSV to onboard many staff at once. Validation preview, duplicate detection, atomic per-row transactions."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Bulk import" },
        ]}
        actions={
          <Button variant="outline" asChild>
            <Link href="/admin/staff">Back to list</Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold">Step 1 — Download CSV template</h3>
              <p className="text-xs text-muted-foreground">
                {staffSampleCsvHeaders.length} columns. Required:{" "}
                <span className="font-medium">firstName, lastName, designation</span>. Use{" "}
                <span className="font-mono">departmentName</span> to auto-link a department.
                Salary fields are in rupees (not paise).
              </p>
            </div>
            <Button asChild>
              <Link href="/api/staff/template" download>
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
              Upload the CSV. Each row is validated independently. On commit, each
              row creates User + Staff in its own transaction. A secure random
              temporary password is generated per staff — surfaced in the result so
              you can hand them out (admins should hand them out via your normal
              channel; the password is shown only once).
            </p>
          </div>
          <ImportClient />
        </CardContent>
      </Card>
    </div>
  );
}
