import { z } from "zod";
import type { CertificateKind } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";
import { getSchoolSettings } from "@/server/settings/service";

export const certificateKinds = ["BONAFIDE", "TRANSFER", "CHARACTER", "LEAVING", "CONDUCT", "OTHER"] as const;

export const certificateCreateSchema = z.object({
  studentId: z.string().min(1),
  kind: z.enum(certificateKinds),
  issueDate: z.string().min(1),
  purpose: z.string().max(200).optional().nullable(),
  body: z.string().min(10).max(8000),
  issuedBy: z.string().max(80).optional().nullable(),
});

export type CertificateCreateInput = z.infer<typeof certificateCreateSchema>;

async function nextSerialNo(kind: CertificateKind) {
  const last = await db.studentCertificate.findFirst({
    where: { kind },
    orderBy: { createdAt: "desc" },
    select: { serialNo: true },
  });
  const prefix = `${kind.slice(0, 3)}-${new Date().getFullYear()}-`;
  if (last && last.serialNo.startsWith(prefix)) {
    const num = Number(last.serialNo.slice(prefix.length)) || 0;
    return `${prefix}${String(num + 1).padStart(4, "0")}`;
  }
  return `${prefix}0001`;
}

export async function listCertificates(params: { studentId?: string; kind?: CertificateKind } = {}) {
  return db.studentCertificate.findMany({
    where: {
      ...(params.studentId ? { studentId: params.studentId } : {}),
      ...(params.kind ? { kind: params.kind } : {}),
    },
    include: {
      student: {
        select: { id: true, firstName: true, lastName: true, admissionNo: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function getCertificate(id: string) {
  return db.studentCertificate.findUnique({
    where: { id },
    include: {
      student: {
        include: {
          enrollments: {
            include: { section: { include: { class: true } }, academicYear: true },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });
}

export async function createCertificate(input: CertificateCreateInput) {
  const serialNo = await nextSerialNo(input.kind);
  const created = await db.studentCertificate.create({
    data: {
      studentId: input.studentId,
      kind: input.kind as CertificateKind,
      serialNo,
      issueDate: new Date(`${input.issueDate}T00:00:00.000Z`),
      purpose: input.purpose ?? null,
      body: input.body,
      issuedBy: input.issuedBy ?? null,
    },
  });
  await recordAudit({
    action: "certificate.create",
    entity: "StudentCertificate",
    entityId: created.id,
    after: created,
  });
  return created;
}

export async function deleteCertificate(id: string) {
  const before = await db.studentCertificate.findUnique({ where: { id } });
  if (!before) return;
  await db.studentCertificate.delete({ where: { id } });
  await recordAudit({
    action: "certificate.delete",
    entity: "StudentCertificate",
    entityId: id,
    before,
  });
}

// ─── Template helpers ─────────────────────────────────────────────────────

export async function buildBonafideTemplate(studentId: string, purpose?: string) {
  const [settings, student] = await Promise.all([
    getSchoolSettings(),
    db.student.findUnique({
      where: { id: studentId },
      include: {
        enrollments: {
          include: { section: { include: { class: true } }, academicYear: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    }),
  ]);
  if (!student) throw new Error("Student not found");
  const enrol = student.enrollments[0];
  const cls = enrol ? `${enrol.section.class.name} - Section ${enrol.section.name}` : "—";
  const year = enrol?.academicYear.name ?? "—";

  return `This is to certify that ${student.firstName} ${student.lastName}, S/o/D/o ${student.fatherName ?? "_____"}, ` +
    `admission no. ${student.admissionNo}, is a bonafide student of ${settings.schoolName} ` +
    `studying in ${cls} during the academic year ${year}.\n\n` +
    `${purpose ? `This certificate is issued for the purpose of: ${purpose}.\n\n` : ""}` +
    `We wish them all the best in their future endeavours.`;
}

export async function buildTransferTemplate(studentId: string) {
  const [settings, student] = await Promise.all([
    getSchoolSettings(),
    db.student.findUnique({
      where: { id: studentId },
      include: {
        enrollments: {
          include: { section: { include: { class: true } }, academicYear: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    }),
  ]);
  if (!student) throw new Error("Student not found");
  const enrol = student.enrollments[0];
  const lastClass = enrol ? `${enrol.section.class.name}` : "—";

  return `This is to certify that ${student.firstName} ${student.lastName}, ` +
    `S/o/D/o ${student.fatherName ?? "_____"}, ` +
    `Date of Birth: ${student.dob ? new Date(student.dob).toDateString() : "_____"}, ` +
    `admission no. ${student.admissionNo}, was a student of ${settings.schoolName}.\n\n` +
    `He/She was last enrolled in ${lastClass}. ` +
    `His/Her conduct and progress during the stay at the school was satisfactory.\n\n` +
    `He/She has been issued this Transfer Certificate at his/her own request.`;
}

export async function buildCharacterTemplate(studentId: string) {
  const [settings, student] = await Promise.all([
    getSchoolSettings(),
    db.student.findUnique({ where: { id: studentId } }),
  ]);
  if (!student) throw new Error("Student not found");
  return `This is to certify that ${student.firstName} ${student.lastName}, ` +
    `admission no. ${student.admissionNo}, is/was a student of ${settings.schoolName}.\n\n` +
    `To the best of our knowledge, the student bears a good moral character and has shown ` +
    `discipline throughout the duration of study at our institution.`;
}
