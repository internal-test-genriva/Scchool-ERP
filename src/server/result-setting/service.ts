import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const resultSettingSchema = z.object({
  showRanking: z.boolean().default(true),
  rankingScope: z.enum(["SECTION", "CLASS", "SCHOOL"]).default("SECTION"),
  showAttendance: z.boolean().default(true),
  showRemarks: z.boolean().default(true),
  showSignature: z.boolean().default(true),
  defaultConfigId: z.string().optional().nullable(),
  resultPublishLocked: z.boolean().default(false),
  parentCanDownload: z.boolean().default(true),
  studentCanDownload: z.boolean().default(true),
  schoolLogoOnReport: z.boolean().default(true),
  notes: z.string().max(1000).optional().nullable(),
});
export type ResultSettingInput = z.infer<typeof resultSettingSchema>;

export async function getResultSetting() {
  const existing = await db.resultSetting.findFirst();
  if (existing) return existing;
  return db.resultSetting.create({ data: {} });
}

export async function updateResultSetting(input: ResultSettingInput) {
  const current = await getResultSetting();
  const updated = await db.resultSetting.update({
    where: { id: current.id },
    data: {
      ...input,
      defaultConfigId: input.defaultConfigId || null,
      notes: input.notes || null,
    },
  });
  await recordAudit({
    action: "result-setting.update",
    entity: "ResultSetting",
    entityId: current.id,
    before: current,
    after: updated,
  });
  return updated;
}
