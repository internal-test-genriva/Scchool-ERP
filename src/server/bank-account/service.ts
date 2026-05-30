import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const bankAccountSchema = z.object({
  staffId: z.string().min(1),
  accountHolderName: z.string().trim().min(2).max(120),
  accountNumber: z.string().trim().min(4).max(40),
  bankName: z.string().trim().min(2).max(120),
  branch: z.string().trim().max(120).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  ifsc: z
    .string()
    .trim()
    .toUpperCase()
    .max(11)
    .regex(/^[A-Z0-9]{0,11}$/, "Only letters and digits")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  isPrimary: z.coerce.boolean().default(false),
  notes: z.string().trim().max(300).optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export type BankAccountInput = z.infer<typeof bankAccountSchema>;

export async function listBankAccounts(staffId: string) {
  return db.bankAccount.findMany({
    where: { staffId },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
  });
}

export async function createBankAccount(input: BankAccountInput) {
  const created = await db.$transaction(async (tx) => {
    if (input.isPrimary) {
      await tx.bankAccount.updateMany({
        where: { staffId: input.staffId, isPrimary: true },
        data: { isPrimary: false },
      });
    }
    return tx.bankAccount.create({ data: input });
  });
  await recordAudit({
    action: "bank_account.create",
    entity: "BankAccount",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateBankAccount(id: string, input: BankAccountInput) {
  const before = await db.bankAccount.findUnique({ where: { id } });
  if (!before) throw new Error("Bank account not found");

  const updated = await db.$transaction(async (tx) => {
    if (input.isPrimary) {
      await tx.bankAccount.updateMany({
        where: { staffId: before.staffId, isPrimary: true, id: { not: id } },
        data: { isPrimary: false },
      });
    }
    return tx.bankAccount.update({ where: { id }, data: input });
  });
  await recordAudit({
    action: "bank_account.update",
    entity: "BankAccount",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteBankAccount(id: string) {
  const before = await db.bankAccount.findUnique({ where: { id } });
  if (!before) throw new Error("Bank account not found");
  await db.bankAccount.delete({ where: { id } });
  await recordAudit({
    action: "bank_account.delete",
    entity: "BankAccount",
    entityId: id,
    before,
  });
}
