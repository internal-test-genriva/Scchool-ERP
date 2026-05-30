import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

// Log the DB host so we can verify .env actually loaded the right URL.
// Mask credentials.
const rawUrl = process.env.DATABASE_URL ?? "";
const safeUrl = rawUrl.replace(/\/\/[^@]+@/, "//***@");
// eslint-disable-next-line no-console
console.log(`[seed] using DATABASE_URL = ${safeUrl || "(not set!)"}`);

const db = new PrismaClient({
  log: ["warn", "error"],
});

function withTimeout<T>(label: string, ms: number, fn: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      reject(new Error(`Timeout after ${ms}ms: ${label}`));
    }, ms);
    fn().then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

/**
 * Retry helper for transient Neon errors (P1001 unreachable, P1017 closed
 * connection, P1002 timeout). Hard-times-out each attempt so we never hang.
 */
async function withRetry<T>(label: string, fn: () => Promise<T>, attempts = 4): Promise<T> {
  let lastErr: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await withTimeout(label, 20_000, fn);
    } catch (err) {
      lastErr = err;
      const code = (err as { code?: string })?.code;
      const msg = (err as Error).message?.split("\n")[0] ?? String(err);
      const transient =
        code === "P1001" ||
        code === "P1002" ||
        code === "P1017" ||
        msg.startsWith("Timeout after");
      // eslint-disable-next-line no-console
      console.error(`[seed] ${label} attempt ${i}/${attempts} failed: ${code ?? "(no code)"} - ${msg}`);
      if (!transient || i === attempts) break;
      const wait = 500 * 2 ** (i - 1);
      await new Promise((r) => setTimeout(r, wait));
      try {
        await db.$disconnect();
      } catch {
        /* ignore */
      }
      try {
        await db.$connect();
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error(`[seed] reconnect failed: ${(e as Error).message}`);
      }
    }
  }
  throw lastErr;
}

const FIRST_NAMES = [
  "Aanya","Aarav","Aditya","Ananya","Anika","Arjun","Arnav","Avani","Diya","Dhruv",
  "Ishaan","Ishita","Kabir","Kavya","Krishna","Manav","Meera","Mohit","Neha","Nikhil",
  "Pari","Priya","Reyansh","Riya","Rohan","Sanvi","Saanvi","Siya","Tanvi","Vihaan",
  "Vivaan","Yash","Zara","Anaya","Aarush","Atharv","Veer","Ayaan","Aarohi","Saira",
];

const LAST_NAMES = [
  "Sharma","Patel","Singh","Kumar","Gupta","Verma","Mehta","Iyer","Reddy","Joshi",
  "Khan","Das","Naidu","Rao","Pandey","Mishra","Choudhary","Agarwal","Bhatt","Kapoor",
];

const SUBJECTS = [
  { name: "Mathematics", code: "MATH" },
  { name: "English", code: "ENG" },
  { name: "Hindi", code: "HIN" },
  { name: "Science", code: "SCI" },
  { name: "Social Studies", code: "SST" },
  { name: "Computer Science", code: "CS" },
  { name: "Physical Education", code: "PE" },
  { name: "Art & Craft", code: "ART" },
];

const DESIGNATIONS = [
  "Principal","Vice Principal","Senior Teacher","Teacher","Assistant Teacher","Librarian","Accountant",
];

function pick<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function pickGender(): "MALE" | "FEMALE" {
  return Math.random() < 0.5 ? "MALE" : "FEMALE";
}

function dobForClass(rank: number): Date {
  // Roughly 5 + rank years old in 2026
  const year = 2026 - (5 + rank);
  const month = 1 + Math.floor(Math.random() * 12);
  const day = 1 + Math.floor(Math.random() * 28);
  return new Date(year, month - 1, day);
}

async function ensureSettings() {
  return withRetry("ensureSettings", async () => {
    let s = await db.schoolSettings.findFirst();
    if (!s) {
      s = await db.schoolSettings.create({
        data: {
          schoolName: "Greenfield Public School",
          shortName: "Greenfield",
          address: "Sector 18, Gurgaon, Haryana",
          phone: "+91 124 4000000",
          email: "office@greenfield.school",
          admissionPrefix: "ADM",
          employeePrefix: "EMP",
        },
      });
    }
    return s;
  });
}

async function ensureYear() {
  return withRetry("ensureYear", () =>
    db.academicYear.upsert({
      where: { name: "2026-27" },
      update: { isActive: true },
      create: {
        name: "2026-27",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2027-03-31"),
        isActive: true,
      },
    }),
  );
}

async function ensureClasses() {
  const classNames = Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`);
  for (let i = 0; i < classNames.length; i++) {
    const name = classNames[i]!;
    await withRetry(`class:${name}`, () =>
      db.class.upsert({
        where: { name },
        update: {},
        create: { name, rank: i + 1 },
      }),
    );
  }
  return withRetry("listClasses", () => db.class.findMany({ orderBy: { rank: "asc" } }));
}

async function ensureSubjects() {
  for (const s of SUBJECTS) {
    await withRetry(`subject:${s.code}`, () =>
      db.subject.upsert({
        where: { code: s.code },
        update: {},
        create: s,
      }),
    );
  }
  return withRetry("listSubjects", () => db.subject.findMany());
}

async function ensureSections(
  classes: { id: string; rank: number; name: string }[],
  yearId: string,
) {
  for (const c of classes) {
    for (const name of ["A", "B", "C"]) {
      await withRetry(`section:${c.name}-${name}`, () =>
        db.section.upsert({
          where: {
            classId_name_academicYearId: {
              classId: c.id,
              name,
              academicYearId: yearId,
            },
          },
          update: {},
          create: {
            classId: c.id,
            name,
            academicYearId: yearId,
            capacity: 40,
          },
        }),
      );
    }
  }
  return withRetry("listSections", () =>
    db.section.findMany({
      where: { academicYearId: yearId },
      include: { class: true },
    }),
  );
}

async function ensureAdmin() {
  const passwordHash = await hash("changeme", 10);
  await withRetry("admin", () =>
    db.user.upsert({
      where: { email: "admin@school.local" },
      update: { passwordHash, name: "School Admin", role: "ADMIN", status: "ACTIVE" },
      create: {
        email: "admin@school.local",
        name: "School Admin",
        passwordHash,
        role: "ADMIN",
        mustChangePassword: true,
      },
    }),
  );
}

async function ensureStaff(subjects: { id: string; name: string }[]) {
  const target = 30;
  const existing = await withRetry("countStaff", () => db.staff.count());
  if (existing >= target) return;

  for (let i = existing + 1; i <= target; i++) {
    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    const employeeNo = `EMP${String(i).padStart(4, "0")}`;
    const email = `${employeeNo.toLowerCase()}@staff.local`;
    const passwordHash = await hash(employeeNo.toLowerCase(), 10);

    const designation = i === 1 ? "Principal" : pick(DESIGNATIONS.slice(1));
    const subjectCount = 1 + Math.floor(Math.random() * 3);
    const subjectSet = new Set<string>();
    while (subjectSet.size < subjectCount) {
      subjectSet.add(pick(subjects).id);
    }

    await withRetry(`staff:${employeeNo}`, async () => {
      const user = await db.user.create({
        data: {
          email,
          name: `${firstName} ${lastName}`,
          passwordHash,
          role: "TEACHER",
          mustChangePassword: false,
        },
      });

      await db.staff.create({
        data: {
          userId: user.id,
          employeeNo,
          firstName,
          lastName,
          designation,
          email,
          joinDate: new Date(2020 + Math.floor(Math.random() * 5), Math.floor(Math.random() * 12), 1),
          qualifications: pick(["M.Sc. + B.Ed.", "M.A. + B.Ed.", "B.Tech + B.Ed.", "M.Ed."]),
          status: "ACTIVE",
          subjects: {
            create: [...subjectSet].map((subjectId) => ({ subjectId })),
          },
        },
      });
    });

    if (i % 5 === 0) {
      // eslint-disable-next-line no-console
      console.log(`[seed] staff ${i}/${target}`);
    }
  }
}

async function ensureStudents(
  sections: { id: string; name: string; classId: string; class: { rank: number; name: string } }[],
  yearId: string,
) {
  const target = 240;
  const existing = await withRetry("countStudents", () => db.student.count());
  if (existing >= target) return;

  for (let i = existing + 1; i <= target; i++) {
    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    const admissionNo = `ADM${String(i).padStart(5, "0")}`;
    const email = `${admissionNo.toLowerCase()}@students.local`;
    const passwordHash = await hash(admissionNo.toLowerCase(), 10);
    const section = pick(sections);

    await withRetry(`student:${admissionNo}`, async () => {
      const user = await db.user.create({
        data: {
          email,
          name: `${firstName} ${lastName}`,
          passwordHash,
          role: "STUDENT",
          mustChangePassword: false,
        },
      });

      const student = await db.student.create({
        data: {
          userId: user.id,
          admissionNo,
          firstName,
          lastName,
          gender: pickGender(),
          dob: dobForClass(section.class.rank),
          rollNo: String(i),
          status: "ACTIVE",
        },
      });

      await db.studentEnrollment.create({
        data: {
          studentId: student.id,
          academicYearId: yearId,
          sectionId: section.id,
          rollNo: String(i),
        },
      });
    });

    if (i % 20 === 0) {
      // eslint-disable-next-line no-console
      console.log(`[seed] students ${i}/${target}`);
    }
  }
}

async function assignClassTeachers(yearId: string) {
  const sections = await withRetry("listSectionsForTeacherAssign", () =>
    db.section.findMany({
      where: { academicYearId: yearId, classTeacherId: null },
      orderBy: [{ class: { rank: "asc" } }, { name: "asc" }],
    }),
  );
  const teachers = await withRetry("listTeachersForAssign", () =>
    db.staff.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "asc" },
      take: sections.length,
    }),
  );
  for (let i = 0; i < Math.min(sections.length, teachers.length); i++) {
    await withRetry(`assignCT:${i}`, () =>
      db.section.update({
        where: { id: sections[i]!.id },
        data: { classTeacherId: teachers[i]!.id },
      }),
    );
  }
}

async function mapClassSubjects(
  classes: { id: string; rank: number }[],
  subjects: { id: string; code: string }[],
) {
  const core = subjects.filter((s) =>
    ["MATH", "ENG", "HIN", "SCI", "SST", "PE"].includes(s.code),
  );
  const elective = subjects.filter((s) => ["CS", "ART"].includes(s.code));

  for (const c of classes) {
    const list = c.rank >= 6 ? [...core, ...elective] : core;
    for (const s of list) {
      await withRetry(`classSubject:${c.id}-${s.code}`, () =>
        db.classSubject.upsert({
          where: {
            classId_subjectId: { classId: c.id, subjectId: s.id },
          },
          update: {},
          create: { classId: c.id, subjectId: s.id },
        }),
      );
    }
  }
}

async function ensureParents() {
  const target = 5;
  const existing = await withRetry("countParents", () => db.parent.count());
  if (existing >= target) return;

  // Get a few real students to link as children
  const allStudents = await withRetry("studentsForParents", () =>
    db.student.findMany({
      where: { deletedAt: null },
      select: { id: true, lastName: true },
      take: target * 2,
      orderBy: { admissionNo: "asc" },
    }),
  );
  if (allStudents.length < target * 2) {
    // eslint-disable-next-line no-console
    console.log("[seed] not enough students to create parents, skipping");
    return;
  }

  for (let i = existing + 1; i <= target; i++) {
    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    const handle = `parent${String(i).padStart(2, "0")}`;
    const email = `${handle}@parents.local`;
    const passwordHash = await hash(handle, 10);

    // Link to two consecutive students
    const childA = allStudents[(i - 1) * 2]!;
    const childB = allStudents[(i - 1) * 2 + 1]!;

    await withRetry(`parent:${handle}`, async () => {
      const user = await db.user.create({
        data: {
          email,
          name: `${firstName} ${lastName}`,
          passwordHash,
          role: "PARENT",
          mustChangePassword: false,
        },
      });

      const parent = await db.parent.create({
        data: {
          userId: user.id,
          firstName,
          lastName,
          phone: `+9198${String(i).padStart(8, "0")}`,
        },
      });

      await db.parentStudent.createMany({
        data: [
          { parentId: parent.id, studentId: childA.id, relation: "Father" },
          { parentId: parent.id, studentId: childB.id, relation: "Father" },
        ],
      });
    });
  }
}

async function ping() {
  // eslint-disable-next-line no-console
  console.log("[seed] pinging database…");
  await withRetry("ping", () => db.$queryRaw`SELECT 1`);
  // eslint-disable-next-line no-console
  console.log("[seed] database reachable ✓");
}

async function main() {
  await ping();
  // eslint-disable-next-line no-console
  console.log("[seed] school settings…");
  await ensureSettings();
  // eslint-disable-next-line no-console
  console.log("[seed] academic year…");
  const year = await ensureYear();
  // eslint-disable-next-line no-console
  console.log("[seed] classes…");
  const classes = await ensureClasses();
  // eslint-disable-next-line no-console
  console.log("[seed] subjects…");
  const subjects = await ensureSubjects();
  // eslint-disable-next-line no-console
  console.log("[seed] mapping class⇄subject…");
  await mapClassSubjects(classes, subjects);
  // eslint-disable-next-line no-console
  console.log("[seed] sections…");
  const sections = await ensureSections(classes, year.id);
  // eslint-disable-next-line no-console
  console.log("[seed] admin user…");
  await ensureAdmin();
  // eslint-disable-next-line no-console
  console.log("[seed] staff (30)…");
  await ensureStaff(subjects);
  // eslint-disable-next-line no-console
  console.log("[seed] students (240)…");
  await ensureStudents(sections, year.id);
  // eslint-disable-next-line no-console
  console.log("[seed] assigning class teachers…");
  await assignClassTeachers(year.id);
  // eslint-disable-next-line no-console
  console.log("[seed] parents (5)…");
  await ensureParents();

  // eslint-disable-next-line no-console
  console.log("✅ Seed complete.");
  // eslint-disable-next-line no-console
  console.log("   Admin    : admin@school.local / changeme");
  // eslint-disable-next-line no-console
  console.log("   Teacher  : emp0001@staff.local / emp0001  (also emp0002…emp0030)");
  // eslint-disable-next-line no-console
  console.log("   Student  : adm00001@students.local / adm00001  (also adm00002…adm00240)");
  // eslint-disable-next-line no-console
  console.log("   Parent   : parent01@parents.local / parent01  (also parent02…parent05)");
}

main()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
