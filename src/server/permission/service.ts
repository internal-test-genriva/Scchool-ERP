import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

/**
 * Canonical permission catalogue. We seed these into the DB so admins can
 * grant / revoke per role from the UI. Adding a new entry here makes it
 * available — re-run `ensurePermissionCatalogue()`.
 */
export const PERMISSION_CATALOGUE: { key: string; description: string }[] = [
  { key: "student.read", description: "View students" },
  { key: "student.write", description: "Create / edit / delete students" },
  { key: "student.import", description: "Bulk import students from CSV" },
  { key: "staff.read", description: "View staff" },
  { key: "staff.write", description: "Create / edit / delete staff" },
  { key: "department.write", description: "Manage departments" },
  { key: "attendance.mark", description: "Mark student attendance" },
  { key: "attendance.report", description: "View school attendance reports" },
  { key: "payroll.run", description: "Generate and approve payroll" },
  { key: "payroll.view", description: "View payroll" },
  { key: "performance.write", description: "Create performance reviews" },
  { key: "notice.write", description: "Post notices" },
  { key: "fee.write", description: "Manage fee structures" },
  { key: "fee.collect", description: "Record fee payments" },
  { key: "exam.write", description: "Schedule exams" },
  { key: "exam.marks_entry", description: "Enter exam marks" },
  { key: "settings.write", description: "Edit school settings" },
];

/**
 * Default grants per role — anyone with the role implicitly has these
 * permissions even if not explicitly granted in the DB. The DB-side grant
 * UI is for adding extra permissions beyond the defaults.
 */
const DEFAULT_GRANTS: Record<Role, string[]> = {
  ADMIN: PERMISSION_CATALOGUE.map((p) => p.key), // admin has everything
  TEACHER: [
    "student.read",
    "staff.read",
    "attendance.mark",
    "exam.marks_entry",
    "notice.write",
  ],
  STUDENT: [],
  PARENT: [],
};

export async function ensurePermissionCatalogue() {
  for (const p of PERMISSION_CATALOGUE) {
    await db.permission.upsert({
      where: { key: p.key },
      update: { description: p.description },
      create: p,
    });
  }
}

export async function listPermissionsWithGrants() {
  await ensurePermissionCatalogue();

  const [permissions, grants] = await Promise.all([
    db.permission.findMany({ orderBy: { key: "asc" } }),
    db.permissionGrant.findMany({
      include: {
        permission: { select: { key: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  const grantsByPerm = new Map<string, { roles: Role[]; users: { id: string; name: string; email: string }[] }>();
  for (const p of permissions) {
    grantsByPerm.set(p.id, { roles: [], users: [] });
  }
  for (const g of grants) {
    const entry = grantsByPerm.get(g.permissionId);
    if (!entry) continue;
    if (g.role) entry.roles.push(g.role);
    if (g.user) entry.users.push(g.user);
  }

  return permissions.map((p) => {
    const defaultRoles = (Object.keys(DEFAULT_GRANTS) as Role[]).filter((role) =>
      DEFAULT_GRANTS[role].includes(p.key),
    );
    const extra = grantsByPerm.get(p.id) ?? { roles: [], users: [] };
    return {
      id: p.id,
      key: p.key,
      description: p.description,
      defaultRoles,
      extraRoles: extra.roles,
      extraUsers: extra.users,
    };
  });
}

export async function setRoleGrant(permissionId: string, role: Role, granted: boolean) {
  if (granted) {
    await db.permissionGrant.upsert({
      where: { permissionId_role: { permissionId, role } },
      update: {},
      create: { permissionId, role },
    });
    await recordAudit({
      action: "permission.grant_role",
      entity: "PermissionGrant",
      after: { permissionId, role },
    });
  } else {
    await db.permissionGrant.deleteMany({ where: { permissionId, role } });
    await recordAudit({
      action: "permission.revoke_role",
      entity: "PermissionGrant",
      before: { permissionId, role },
    });
  }
}

export function defaultGrantsFor(role: Role): readonly string[] {
  return DEFAULT_GRANTS[role];
}
