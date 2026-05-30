import { requireRole } from "@/server/auth/guard";
import { buildStaffSampleCsv } from "@/server/staff-import/service";

export const runtime = "nodejs";

export async function GET() {
  await requireRole(["ADMIN"]);
  const csv = buildStaffSampleCsv();
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="staff-import-template.csv"',
    },
  });
}
