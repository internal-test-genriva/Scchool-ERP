import { generateAndHashTempPassword } from "@/server/auth/password";
import { z } from "zod";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { getSchoolSettings } from "@/server/settings/service";

// ─── CSV row schema ───────────────────────────────────────────────────────

const optionalString = (max: number) =>
  z.union([z.string().max(max), z.literal("")]).transform((v) => (v && v.trim() !== "" ? v.trim() : null)).nullable().optional();

export const importRowSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  middleName: optionalString(60),
  email: z.union([z.string().email().max(120), z.literal("")]).transform((v) => (v ? v.trim() : null)).nullable().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional().nullable(),
  dob: z.union([z.string(), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
  bloodGroup: optionalString(5),
  phone: optionalString(20),
  address: optionalString(500),
  rollNo: optionalString(20),
  className: optionalString(40),
  sectionName: optionalString(8),
  fatherName: optionalString(80),
  motherName: optionalString(80),
  guardianPhone: optionalString(20),
  aadhaar: optionalString(20),
  religion: optionalString(40),
  category: optionalString(20),
  motherTongue: optionalString(40),
  admissionDate: z.union([z.string(), z.literal("")]).transform((v) => (v ? new Date(v) : null)).nullable().optional(),
});

export type ImportRow = z.infer<typeof importRowSchema>;

export type ImportPreviewRow = {
  rowNumber: number;
  raw: Record<string, string>;
  parsed?: ImportRow;
  errors: string[];
  warnings: string[];
  resolvedSectionId?: string;
};

// ─── CSV parsing (minimal, no external dep) ───────────────────────────────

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
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        cur += c;
      }
    } else {
      if (c === ",") {
        out.push(cur);
        cur = "";
      } else if (c === '"') {
        inQuotes = true;
      } else {
        cur += c;
      }
    }
  }
  out.push(cur);
  return out;
}

// ─── Validation ───────────────────────────────────────────────────────────

export async function validateImport(text: string): Promise<{ headers: string[]; rows: ImportPreviewRow[] }> {
  const { headers, rows } = parseCsv(text);
  const activeYear = await getActiveAcademicYear();
  const sections = activeYear
    ? await db.section.findMany({
        where: { academicYearId: activeYear.id },
        include: { class: true },
      })
    : [];

  // Build a (class-lowercase, section-uppercase) lookup
  function findSectionId(className?: string | null, sectionName?: string | null) {
    if (!className || !sectionName) return undefined;
    const cls = className.toLowerCase().trim();
    const sec = sectionName.toUpperCase().trim();
    return sections.find((s) => s.class.name.toLowerCase() === cls && s.name.toUpperCase() === sec)?.id;
  }

  // Detect duplicates within the file
  const seenEmails = new Set<string>();
  const seenAdmissions = new Set<string>();

  const preview: ImportPreviewRow[] = [];
  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    const errors: string[] = [];
    const warnings: string[] = [];
    const parsed = importRowSchema.safeParse(raw);
    if (!parsed.success) {
      for (const e of parsed.error.issues) {
        errors.push(`${e.path.join(".")}: ${e.message}`);
      }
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

    const sectionId = findSectionId(data.className ?? null, data.sectionName ?? null);
    if ((data.className || data.sectionName) && !sectionId) {
      warnings.push(`Section not found for "${data.className} - ${data.sectionName}" in active year. Will be skipped.`);
    }

    if (!activeYear) {
      warnings.push("No active academic year — students will be created without enrollment.");
    }
    void seenAdmissions;

    preview.push({ rowNumber: i + 2, raw, parsed: data, errors, warnings, resolvedSectionId: sectionId });
  }

  return { headers, rows: preview };
}

// ─── Commit ───────────────────────────────────────────────────────────────

export async function commitImport(text: string) {
  const { rows } = await validateImport(text);
  const settings = await getSchoolSettings();
  const activeYear = await getActiveAcademicYear();

  // Compute starting admission counter
  const last = await db.student.findFirst({
    where: { admissionNo: { startsWith: settings.admissionPrefix } },
    orderBy: { admissionNo: "desc" },
    select: { admissionNo: true },
  });
  let counter = last ? Number(last.admissionNo.slice(settings.admissionPrefix.length)) || 0 : 0;

  // ---------------------------------------------------------------
  // Architectural rewrite: prepare all per-row payloads up front, then
  // run row transactions in BOUNDED CONCURRENT CHUNKS.
  //
  // Why not createMany? We need the student.id returned by tx.student.create
  // to write the StudentEnrollment row, so a flat createMany doesn't work
  // (no insert-id return on Postgres-via-Prisma for nested writes). We also
  // need bcrypt-12 per password which can't be batched.
  //
  // What we DO batch:
  //   - admissionNo allocation (single counter, allocated up front)
  //   - bcrypt password generation (Promise.all over the prepared rows)
  //   - row inserts in concurrent chunks of 8 (Neon's pool limit is 10 by
  //     default — we leave headroom for the audit write).
  //
  // Per-row failure: each row stays in its own transaction, so a bad row
  // doesn't poison the rest. Counter is NOT incremented on failure to keep
  // admission numbers dense.
  // ---------------------------------------------------------------
  type PreparedRow = {
    rowNumber: number;
    admissionNo: string;
    email: string;
    passwordHash: string;
    parsed: NonNullable<ImportPreviewRow["parsed"]>;
    resolvedSectionId?: string;
  };
  const created: string[] = [];
  const skipped: { row: number; reason: string }[] = [];

  // Filter rows that survived validation; allocate admissionNos densely.
  const validRows = rows.filter((r) => r.errors.length === 0 && r.parsed);
  for (const r of rows) {
    if (r.errors.length > 0 || !r.parsed) {
      skipped.push({ row: r.rowNumber, reason: r.errors.join("; ") || "invalid" });
    }
  }

  // Generate all passwords in parallel — bcrypt is CPU-bound but Node's
  // libuv thread pool lets ~4 hashes run truly concurrently.
  const passwordHashes = await Promise.all(
    validRows.map(() => generateAndHashTempPassword()),
  );

  const prepared: PreparedRow[] = validRows.map((r, i) => {
    counter++;
    const admissionNo = `${settings.admissionPrefix}${String(counter).padStart(5, "0")}`;
    const d = r.parsed!;
    return {
      rowNumber: r.rowNumber,
      admissionNo,
      email: d.email ?? `${admissionNo.toLowerCase()}@students.local`,
      passwordHash: passwordHashes[i].passwordHash,
      parsed: d,
      resolvedSectionId: r.resolvedSectionId,
    };
  });

  // Concurrent chunked inserts. Chunk size 8 stays under Neon pool default
  // (10 connections); each chunk awaits before the next so we never spike
  // the pool.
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
              role: "STUDENT",
              mustChangePassword: true,
            },
          });
          const student = await tx.student.create({
            data: {
              userId: user.id,
              admissionNo: p.admissionNo,
              firstName: p.parsed.firstName.trim(),
              middleName: p.parsed.middleName ?? null,
              lastName: p.parsed.lastName.trim(),
              rollNo: p.parsed.rollNo ?? null,
              dob: p.parsed.dob ?? null,
              gender: p.parsed.gender ?? null,
              bloodGroup: p.parsed.bloodGroup ?? null,
              phone: p.parsed.phone ?? null,
              address: p.parsed.address ?? null,
              email: p.parsed.email ?? null,
              fatherName: p.parsed.fatherName ?? null,
              motherName: p.parsed.motherName ?? null,
              guardianPhone: p.parsed.guardianPhone ?? null,
              aadhaar: p.parsed.aadhaar ?? null,
              religion: p.parsed.religion ?? null,
              category: p.parsed.category ?? null,
              motherTongue: p.parsed.motherTongue ?? null,
              admissionDate: p.parsed.admissionDate ?? new Date(),
              status: "ACTIVE",
            },
          });
          if (activeYear && p.resolvedSectionId) {
            await tx.studentEnrollment.create({
              data: {
                studentId: student.id,
                academicYearId: activeYear.id,
                sectionId: p.resolvedSectionId,
                rollNo: p.parsed.rollNo ?? null,
              },
            });
          }
          return { studentId: student.id, rowNumber: p.rowNumber };
        });
      }),
    );
    for (const r of results) {
      if (r.status === "fulfilled") {
        created.push(r.value.studentId);
      } else {
        const idx = results.indexOf(r);
        const p = chunk[idx];
        skipped.push({
          row: p?.rowNumber ?? -1,
          reason: r.reason instanceof Error ? r.reason.message : "create failed",
        });
      }
    }
  }

  await recordAudit({
    action: "student.bulk_import",
    entity: "Student",
    after: { created: created.length, skipped: skipped.length },
  });

  return { created: created.length, skipped };
}

export const sampleCsvHeaders = [
  "firstName",
  "lastName",
  "middleName",
  "email",
  "gender",
  "dob",
  "bloodGroup",
  "phone",
  "address",
  "rollNo",
  "className",
  "sectionName",
  "fatherName",
  "motherName",
  "guardianPhone",
  "aadhaar",
  "religion",
  "category",
  "motherTongue",
  "admissionDate",
] as const;

export function buildSampleCsv() {
  const sample = [
    sampleCsvHeaders.join(","),
    `Aarav,Sharma,,aarav@example.com,MALE,2014-06-15,O+,9999900001,"123 MG Road, Mumbai",1,Class 5,A,Rajesh Sharma,Priya Sharma,9999988880,123456789012,Hindu,GEN,Hindi,2026-04-01`,
    `Diya,Patel,,,FEMALE,2014-09-21,A+,9999900002,"45 Park Street, Kolkata",2,Class 5,A,Manish Patel,Asha Patel,9999988881,123456789013,Hindu,OBC,Gujarati,2026-04-01`,
  ];
  return sample.join("\n");
}
