import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const settingsSchema = z.object({
  paymentDay: z.coerce.number().int().min(1).max(28).default(1),
  lockDay: z.coerce.number().int().min(1).max(31).default(25),
  processingDay: z.coerce.number().int().min(1).max(31).default(28),
  fiscalYearStartMonth: z.coerce.number().int().min(1).max(12).default(4),
  defaultTemplateId: z.string().optional().nullable(),
  roundingMode: z.enum(["NEAREST", "UP", "DOWN"]).default("NEAREST"),
  roundingPaise: z.coerce.number().int().min(1).max(10_000).default(100),
  payslipFooter: z.string().max(500).optional().nullable(),
  bankName: z.string().max(80).optional().nullable(),
  bankAccount: z.string().max(40).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

export async function getPayrollSettings() {
  let s = await db.payrollSettings.findFirst();
  if (!s) {
    s = await db.payrollSettings.create({ data: {} });
  }
  return s;
}

export async function updatePayrollSettings(input: SettingsInput) {
  const current = await getPayrollSettings();
  const updated = await db.payrollSettings.update({
    where: { id: current.id },
    data: {
      paymentDay: input.paymentDay,
      lockDay: input.lockDay,
      processingDay: input.processingDay,
      fiscalYearStartMonth: input.fiscalYearStartMonth,
      defaultTemplateId: input.defaultTemplateId ?? null,
      roundingMode: input.roundingMode,
      roundingPaise: input.roundingPaise,
      payslipFooter: input.payslipFooter ?? null,
      bankName: input.bankName ?? null,
      bankAccount: input.bankAccount ?? null,
      notes: input.notes ?? null,
    },
  });
  await recordAudit({
    action: "payroll_settings.update",
    entity: "PayrollSettings",
    entityId: current.id,
    before: current,
    after: updated,
  });
  return updated;
}

export function applyRounding(paise: number, mode: "NEAREST" | "UP" | "DOWN", step: number) {
  if (step <= 1) return Math.round(paise);
  if (mode === "UP") return Math.ceil(paise / step) * step;
  if (mode === "DOWN") return Math.floor(paise / step) * step;
  return Math.round(paise / step) * step;
}
