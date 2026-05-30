"use server";

import { revalidatePath } from "next/cache";
import type { PayrollStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import { invalidate } from "@/lib/cache";
import {
  generateMonthlyPayroll,
  payrollGenerateSchema,
  setPayrollStatus,
} from "@/server/payroll/service";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export async function generatePayrollAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = payrollGenerateSchema.safeParse({
    year: formData.get("year"),
    month: formData.get("month"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    const result = await generateMonthlyPayroll(parsed.data);
    // Big bulk op — bust every payroll list AND loan/adjustment-derived data.
    invalidate(["payroll:list", "payroll", "loans", "leave"]);
    revalidatePath("/admin/staff/payroll");
    revalidatePath("/admin/payroll/pay");
    revalidatePath("/admin/payroll/reports");
    return {
      ok: true,
      message: `Created ${result.created}, updated ${result.updated}${
        result.skipped > 0 ? `, skipped ${result.skipped} already paid/approved` : ""
      }`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to generate" };
  }
}

const ALLOWED: PayrollStatus[] = ["DRAFT", "APPROVED", "PAID", "CANCELLED"];

export async function setPayrollStatusAction(
  id: string,
  status: string,
): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  if (!ALLOWED.includes(status as PayrollStatus)) {
    return { ok: false, error: "Invalid status" };
  }
  try {
    await setPayrollStatus(id, status as PayrollStatus);
    invalidate(["payroll:list", `payroll:detail:${id}`, "payroll"]);
    revalidatePath("/admin/staff/payroll");
    revalidatePath("/admin/payroll/pay");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
