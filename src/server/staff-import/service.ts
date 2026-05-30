/**
 * Bulk staff CSV import — mirrors the student-import architecture so the
 * admin UI feels identical and the operational invariants match.
 *
 * Architectural choices (parity with student-import):
 *  - Two-step flow: validate → preview → commit.
 *  - Per-row Zod validation with row-level errors + warnings.
 *  - Up-front allocation: employeeNo counter, bcrypt-12 password hashes
 *    in parallel via Promise.all so the chunked inserts don't block on
 *    CPU-bound hashing.
 *  - Concurrent chunked inserts (size 8) — each row in its own
 *    transaction (User + Staff atomic) for isolation; a single bad row
 *    cannot poison the rest of the batch.
 *  - All audit/RBAC concerns live in the action layer, same as student-import.
 */
import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getSchoolSettings } from "@/server/settings/service";
import { generateAndHashTempPassword } from "@/server/auth/password";

const optionalString = (max: number) =>
  z.union([z.string().max(max), z.literal("")]).transform((v) => (v && v.trim() !== "" ? v.trim() : null)).nullable().optional();

const rupeesToPaise = z
  .union([z.string(), z.number(), z.literal("")])
  .transform((v) => {
    if (v === "" || v == null) return 0;
    const n = typeof v === "string" ? Number(v) : v;
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.round(n * 100);
  });

export const staffImportRowSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  middleName: optionalString(60),
  designation: z.string().trim().min(1).max(60),
  email: z.union([z.string().email().max(120), z.literal("")]).transform((v) => (v ? v.trim() : null)).nullable().optional(),
  phone: optionalString(20),
  phone2: optionalString(20),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional().nullable(),
  dob: z.union([z.string(), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  bloodGroup: optionalString(8),
  address: optionalString(500),
  joinDate: z.union([z.string(), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  qualifications: optionalString(500),
  departmentName: optionalString(80),
  fatherName: optionalString(120),
  motherName: optionalString(120),
  spouseName: optionalString(120),
  pan: optionalString(10),
  aadhaar: optionalString(12),
  uan: optionalString(20),
  basicSalary: rupeesToPaise.optional(),
  hra: rupeesToPaise.optional(),
  allowances: rupeesToPaise.optional(),
});

export type StaffImportRow = z.infer<typeof staffImportRowSchema>;

export type StaffImportPreviewRow = {
  rowNumber: number;
  raw: Record<string, string>;
  parsed?: StaffImportRow;
  errors: string[];
  warnings: string[];
  resolvedDepartmentId?: string;
};

// ─── CSV parsing (shares the implementation pattern with student-import) ──

export function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = (values[idx] ?? "").trim();
    });
    rows.push(row);
  }
  return { headers, rows };
}

function splitCsvLine(line: string) {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else cur += c;
    } else {
      if (c === ",") { out.push(cur); cur = ""; }
      else if (c === '"') inQuotes = true;
      else cur += c;
    }
  }
  out.push(cur);
  return out;
}

// ─── Validation ───────────────────────────────────────────────────────────

export async function validateImport(text: string): Promise<{ headers: string[]; rows: StaffImportPreviewRow[] }> {
  const { headers, rows } = parseCsv(text);
  const departments = await db.department.findMany({ select: { id: true, name: true } });

  function findDeptId(name?: string | null) {
    if (!name) return undefined;
    const lc = name.toLowerCase().trim();
    return departments.find((d) => d.name.toLowerCase() === lc)?.id;
  }

  const seenEmails = new Set<string>();
  const preview: StaffImportPreviewRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    const errors: string[] = [];
    const warnings: string[] = [];
    const parsed = staffImportRowSchema.safeParse(raw);
    if (!parsed.success) {
      for (const e of parsed.error.issues) errors.push(`${e.path.join(".")}: ${e.message}`);
      preview.push({ rowNumber: i + 2, raw, errors, warnings });
      continue;
    }

    const data = parsed.data;
    if (data.email && seenEmails.has(data.email)) errors.push(`Duplicate email in file: ${data.email}`);
    if (data.email) seenEmails.add(data.email);

    if (data.email) {
      const existing = await db.user.findUnique({ where: { email: data.email } });
      if (existing) warnings.push(`Email already exists in system: ${data.email}`);
    }

    const resolvedDepartmentId = findDeptId(data.departmentName ?? null);
    if (data.departmentName && !resolvedDepartmentId) {
      warnings.push(`Department "${data.departmentName}" not found — staff will be created without a department.`);
    }

    preview.push({ rowNumber: i + 2, raw, parsed: data, errors, warnings, resolvedDepartmentId });
  }

  return { headers, rows: preview };
}

// ─── Commit ───────────────────────────────────────────────────────────────

export async function commitImport(text: string) {
  const { rows } = await validateImport(text);
  const settings = await getSchoolSettings();

  // Densely allocate employeeNo from the highest existing row + 1.
  const last = await db.staff.findFirst({
    where: { employeeNo: { startsWith: settings.employeePrefix } },
    orderBy: { employeeNo: "desc" },
    select: { employeeNo: true },
  });
  let counter = last
    ? Number(last.employeeNo.slice(settings.employeePrefix.length)) || 0
    : 0;

  const created: string[] = [];
  const skipped: { row: number; reason: string }[] = [];
  // Track raw temp passwords so the admin can export a credential file once.
  const credentials: { employeeNo: string; email: string; tempPassword: string }[] = [];

  const validRows = rows.filter((r) => r.errors.length === 0 && r.parsed);
  for (const r of rows) {
    if (r.errors.length > 0 || !r.parsed) {
      skipped.push({ row: r.rowNumber, reason: r.errors.join("; ") || "invalid" });
    }
  }

  // Pre-generate passwords in parallel — bcrypt is CPU bound and Node's
  // libuv thread pool runs ~4 concurrently. For 100 staff this drops total
  // time from ~25s sequential to ~6s.
  const passwordHashes = await Promise.all(
    validRows.map(() => generateAndHashTempPassword()),
  );

  type PreparedRow = {
    rowNumber: number;
    employeeNo: string;
    email: string;
    passwordHash: string;
    tempPassword: string;
    parsed: NonNullable<StaffImportPreviewRow["parsed"]>;
    resolvedDepartmentId?: string;
  };
  const prepared: PreparedRow[] = validRows.map((r, i) => {
    counter++;
    const employeeNo = `${settings.employeePrefix}${String(counter).padStart(4, "0")}`;
    const d = r.parsed!;
    return {
      rowNumber: r.rowNumber,
      employeeNo,
      email: d.email ?? `${employeeNo.toLowerCase()}@staff.local`,
      passwordHash: passwordHashes[i].passwordHash,
      tempPassword: passwordHashes[i].raw,
      parsed: d,
      resolvedDepartmentId: r.resolvedDepartmentId,
    };
  });

  // Bounded concurrent chunks (8 at a time) — keeps under Neon pool limit.
  const CHUNK_SIZE = 8;
  for (let i = 0; i < prepared.length; i += CHUNK_SIZE) {
    const chunk = prepared.slice(i, i + CHUNK_SIZE);
    const results = await Promise.allSettled(
      chunk.map(async (p) => {
        return db.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: {
              email: p.email,
              name: `${p.parsed.firstName} ${p.parsed.lastName}`.trim(),
              passwordHash: p.passwordHash,
              role: "TEACHER",
              mustChangePassword: true,
            },
          });
          const staff = await tx.staff.create({
            data: {
              userId: user.id,
              employeeNo: p.employeeNo,
              firstName: p.parsed.firstName.trim(),
              middleName: p.parsed.middleName ?? null,
              lastName: p.parsed.lastName.trim(),
              designation: p.parsed.designation.trim(),
              email: p.email,
              phone: p.parsed.phone ?? null,
              phone2: p.parsed.phone2 ?? null,
              dob: p.parsed.dob ?? null,
              gender: p.parsed.gender ?? null,
              bloodGroup: p.parsed.bloodGroup ?? null,
              address: p.parsed.address ?? null,
              joinDate: p.parsed.joinDate ?? null,
              qualifications: p.parsed.qualifications ?? null,
              departmentId: p.resolvedDepartmentId ?? null,
              fatherName: p.parsed.fatherName ?? null,
              motherName: p.parsed.motherName ?? null,
              spouseName: p.parsed.spouseName ?? null,
              pan: p.parsed.pan ?? null,
              aadhaar: p.parsed.aadhaar ?? null,
              uan: p.parsed.uan ?? null,
              basicSalaryPaise: p.parsed.basicSalary ?? 0,
              hraPaise: p.parsed.hra ?? 0,
              allowancesPaise: p.parsed.allowances ?? 0,
              status: "ACTIVE",
            },
          });
          return { staffId: staff.id, rowNumber: p.rowNumber, employeeNo: p.employeeNo, email: p.email, tempPassword: p.tempPassword };
        });
      }),
    );
    for (let idx = 0; idx < results.length; idx++) {
      const r = results[idx];
      const p = chunk[idx];
      if (r.status === "fulfilled") {
        created.push(r.value.staffId);
        credentials.push({
          employeeNo: r.value.employeeNo,
          email: r.value.email,
          tempPassword: r.value.tempPassword,
        });
      } else {
        skipped.push({
          row: p?.rowNumber ?? -1,
          reason: r.reason instanceof Error ? r.reason.message : "create failed",
        });
      }
    }
  }

  await recordAudit({
    action: "staff.bulk_import",
    entity: "Staff",
    after: { created: created.length, skipped: skipped.length },
  });

  return { created: created.length, skipped, credentials };
}

// ─── Sample CSV ───────────────────────────────────────────────────────────

export const staffSampleCsvHeaders = [
  "firstName",
  "lastName",
  "middleName",
  "designation",
  "email",
  "phone",
  "phone2",
  "gender",
  "dob",
  "bloodGroup",
  "address",
  "joinDate",
  "qualifications",
  "departmentName",
  "fatherName",
  "motherName",
  "spouseName",
  "pan",
  "aadhaar",
  "uan",
  "basicSalary",
  "hra",
  "allowances",
] as const;

export function buildStaffSampleCsv() {
  return [
    staffSampleCsvHeaders.join(","),
    `Anjali,Verma,,Mathematics Teacher,anjali@school.local,9999900001,,FEMALE,1988-03-12,O+,"Andheri West, Mumbai",2024-04-01,B.Sc M.Ed,Mathematics,Suresh Verma,Geeta Verma,,ABCDE1234F,123456789012,UAN-12345,45000,15000,5000`,
    `Rakesh,Iyer,K,Science Teacher,,9999900002,,MALE,1985-07-21,B+,"Koramangala, Bengaluru",2024-04-01,M.Sc,Science,,,Asha Iyer,FGHIJ5678K,123456789013,,50000,18000,7000`,
  ].join("\n");
}
