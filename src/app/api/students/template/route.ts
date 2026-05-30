import { buildSampleCsv } from "@/server/student-import/service";

export async function GET() {
  const csv = buildSampleCsv();
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="students-template.csv"',
    },
  });
}
