"use server";

import { revalidatePath } from "next/cache";
import type { LoanStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guard";
import {
  createLoan,
  deleteLoan,
  loanSchema,
  loanStatusOptions,
  setLoanStatus,
} from "@/server/loan/service";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

export async function createLoanAction(formData: FormData): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  const parsed = loanSchema.safeParse({
    staffId: formData.get("staffId"),
    principal: formData.get("principal"),
    tenureMonths: formData.get("tenureMonths"),
    reason: formData.get("reason"),
    startYear: formData.get("startYear") || null,
    startMonth: formData.get("startMonth") || null,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    const created = await createLoan(parsed.data);
    revalidatePath("/admin/staff/loans");
    revalidatePath(`/admin/staff/${parsed.data.staffId}`);
    return { ok: true, id: created.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function setLoanStatusAction(id: string, status: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  if (!(loanStatusOptions as readonly string[]).includes(status)) {
    return { ok: false, error: "Invalid status" };
  }
  try {
    await setLoanStatus(id, status as LoanStatus);
    revalidatePath("/admin/staff/loans");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteLoanAction(id: string): Promise<ActionResult> {
  await requireRole(["ADMIN"]);
  try {
    await deleteLoan(id);
    revalidatePath("/admin/staff/loans");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
