import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

const DEFAULT_NAME = "My School";

/**
 * Deduped per request via React.cache — the Shell layout, the dashboard,
 * the settings page can all call this and it hits the DB exactly once.
 */
export const getSchoolSettings = cache(async () => {
  let settings = await db.schoolSettings.findFirst();
  if (!settings) {
    settings = await db.schoolSettings.create({
      data: { schoolName: DEFAULT_NAME },
    });
  }
  return settings;
});

export const settingsSchema = z.object({
  schoolName: z.string().trim().min(2, "School name is required").max(120),
  shortName: z.string().trim().max(60).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  address: z.string().trim().max(500).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  phone: z.string().trim().max(40).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  email: z.string().email("Invalid email").optional().or(z.literal("")).transform((v) => (v ? v : null)),
  websiteUrl: z.string().url("Invalid URL").optional().or(z.literal("")).transform((v) => (v ? v : null)),
  logoUrl: z.string().url("Invalid URL").optional().or(z.literal("")).transform((v) => (v ? v : null)),
  principal: z.string().trim().max(120).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  admissionPrefix: z.string().trim().min(1, "Required").max(10),
  employeePrefix: z.string().trim().min(1, "Required").max(10),
  locale: z.string().trim().min(2).max(10).default("en-IN"),
  currency: z.string().trim().min(3).max(8).default("INR"),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

export async function updateSchoolSettings(input: SettingsInput) {
  const before = await getSchoolSettings();
  const updated = await db.schoolSettings.update({
    where: { id: before.id },
    data: input,
  });
  await recordAudit({
    action: "settings.update",
    entity: "SchoolSettings",
    entityId: before.id,
    before,
    after: updated,
  });
  return updated;
}
