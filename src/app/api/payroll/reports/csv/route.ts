import { NextResponse } from "next/server";
import { requireRole } from "@/server/auth/guard";
import { listPayrolls } from "@/server/payroll/service";

function csvEscape(v: unknown) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: Request) {
  await requireRole(["ADMIN"]);
  const url = new URL(req.url);
  const year = Number(url.searchParams.get("year")) || new Date().getFullYear();
  const month = Number(url.searchParams.get("month")) || new Date().getMonth() + 1;

  const rows = await listPayrolls({ year, month });

  const headers = [
    "Employee No", "Name", "Department", "Designation",
    "Basic (₹)", "HRA (₹)", "Allowances (₹)", "Deductions (₹)", "Net (₹)",
    "Working days", "Present days", "Status", "Paid at",
  ];

  const lines = [headers.join(",")];
  for (const p of rows) {
    lines.push([
      p.staff.employeeNo,
      `${p.staff.firstName} ${p.staff.lastName}`,
      p.staff.department?.name ?? "",
      p.staff.designation,
      (p.basicPaise / 100).toFixed(2),
      (p.hraPaise / 100).toFixed(2),
      (p.allowancesPaise / 100).toFixed(2),
      (p.deductionsPaise / 100).toFixed(2),
      (p.netPaise / 100).toFixed(2),
      p.workingDays,
      p.presentDays,
      p.status,
      p.paidAt ? new Date(p.paidAt).toISOString().slice(0, 10) : "",
    ].map(csvEscape).join(","));
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="payroll-${year}-${String(month).padStart(2, "0")}.csv"`,
    },
  });
}
