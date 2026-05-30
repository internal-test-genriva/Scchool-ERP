import { db } from "@/lib/db";
import { auth } from "@/auth";
import type { Prisma } from "@prisma/client";

export type AuditInput = {
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
};

/**
 * Record a mutation in the AuditLog. Looks up the actor from the current
 * session by default. Pass `actorId` explicitly for system actions (cron,
 * webhooks) that run without a user session.
 */
export async function recordAudit(
  input: AuditInput,
  opts: { actorId?: string | null; actorName?: string | null } = {},
) {
  let actorId = opts.actorId ?? null;
  let actorName = opts.actorName ?? null;

  if (!actorId) {
    try {
      const session = await auth();
      if (session?.user) {
        actorId = session.user.id;
        actorName = session.user.name ?? session.user.email ?? null;
      }
    } catch {
      // auth() can fail in non-request contexts — leave actor null
    }
  }

  await db.auditLog.create({
    data: {
      actorId,
      actorName,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      before: (input.before ?? undefined) as Prisma.InputJsonValue | undefined,
      after:  (input.after  ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}
