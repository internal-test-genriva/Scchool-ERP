import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const RELATIONS = [
  "Father", "Mother", "Spouse", "Son", "Daughter",
  "Brother", "Sister", "Guardian", "Other",
] as const;

export const familyMemberSchema = z.object({
  staffId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  relation: z.enum(RELATIONS),
  dob: z.union([z.string().min(1), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  occupation: z.string().trim().max(120).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  phone: z.string().trim().max(20).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  isDependent: z.coerce.boolean().default(false),
  isEmergencyContact: z.coerce.boolean().default(false),
  notes: z.string().trim().max(300).optional().or(z.literal("")).transform((v) => (v ? v : null)),
});

export type FamilyMemberInput = z.infer<typeof familyMemberSchema>;

export async function listFamilyMembers(staffId: string) {
  return db.familyMember.findMany({
    where: { staffId },
    orderBy: { createdAt: "asc" },
  });
}

export async function createFamilyMember(input: FamilyMemberInput) {
  const created = await db.familyMember.create({ data: input });
  await recordAudit({
    action: "family_member.create",
    entity: "FamilyMember",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function updateFamilyMember(id: string, input: FamilyMemberInput) {
  const before = await db.familyMember.findUnique({ where: { id } });
  if (!before) throw new Error("Family member not found");
  const updated = await db.familyMember.update({ where: { id }, data: input });
  await recordAudit({
    action: "family_member.update",
    entity: "FamilyMember",
    entityId: id,
    before,
    after: updated,
  });
  return updated;
}

export async function deleteFamilyMember(id: string) {
  const before = await db.familyMember.findUnique({ where: { id } });
  if (!before) throw new Error("Family member not found");
  await db.familyMember.delete({ where: { id } });
  await recordAudit({
    action: "family_member.delete",
    entity: "FamilyMember",
    entityId: id,
    before,
  });
}
