import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const STAFF_DOC_CATEGORIES = ["Identity", "Certificate", "Contract", "Other"] as const;

export const staffDocumentSchema = z.object({
  staffId: z.string().min(1),
  label: z.string().trim().min(1).max(120),
  url: z.string().url(),
  category: z.enum(STAFF_DOC_CATEGORIES).default("Other"),
});

export type StaffDocumentInput = z.infer<typeof staffDocumentSchema>;

export async function listStaffDocuments(staffId: string) {
  return db.staffDocument.findMany({
    where: { staffId },
    orderBy: { uploadedAt: "desc" },
  });
}

export async function createStaffDocument(input: StaffDocumentInput) {
  const created = await db.staffDocument.create({ data: input });
  await recordAudit({
    action: "staff_document.create",
    entity: "StaffDocument",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function deleteStaffDocument(id: string) {
  const before = await db.staffDocument.findUnique({ where: { id } });
  if (!before) throw new Error("Document not found");
  await db.staffDocument.delete({ where: { id } });
  await recordAudit({
    action: "staff_document.delete",
    entity: "StaffDocument",
    entityId: id,
    before,
  });
}
