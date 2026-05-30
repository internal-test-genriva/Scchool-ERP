"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import {
  createResultConfig, updateResultConfig, deleteResultConfig, resultConfigSchema,
} from "@/server/result-config/service";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

export async function saveConfigAction(id: string | null, input: unknown): Promise<Result> {
  await requireRole(["ADMIN"]);
  const parsed = resultConfigSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  try {
    if (id) {
      await updateResultConfig(id, parsed.data);
      revalidatePath("/admin/result/configuration");
      return { ok: true, id };
    }
    const r = await createResultConfig(parsed.data);
    revalidatePath("/admin/result/configuration");
    return { ok: true, id: r.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteConfigAction(id: string): Promise<Result> {
  await requireRole(["ADMIN"]);
  try {
    await deleteResultConfig(id);
    revalidatePath("/admin/result/configuration");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
