"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/server/auth/guard";
import { invalidateDomain } from "@/lib/cache";
import { validateImport, commitImport } from "@/server/staff-import/service";

export type PreviewRow = {
  rowNumber: number;
  raw: Record<string, string>;
  errors: string[];
  warnings: string[];
  parsed?: unknown;
  resolvedDepartmentId?: string;
};

export type PreviewResult =
  | { ok: true; headers: string[]; rows: PreviewRow[] }
  | { ok: false; error: string };

export async function previewStaffImportAction(text: string): Promise<PreviewResult> {
  await requireRole(["ADMIN"]);
  try {
    const result = await validateImport(text);
    return { ok: true, headers: result.headers, rows: result.rows };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export type CommitResult =
  | {
      ok: true;
      created: number;
      skipped: { row: number; reason: string }[];
      credentials: { employeeNo: string; email: string; tempPassword: string }[];
    }
  | { ok: false; error: string };

export async function commitStaffImportAction(text: string): Promise<CommitResult> {
  await requireRole(["ADMIN"]);
  try {
    const result = await commitImport(text);
    invalidateDomain("staff");
    revalidatePath("/admin/staff");
    return {
      ok: true,
      created: result.created,
      skipped: result.skipped,
      credentials: result.credentials,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
