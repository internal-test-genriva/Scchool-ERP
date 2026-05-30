import { z } from "zod";
import type { NotificationChannel } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/server/audit/log";

export const channelOptions = ["INAPP", "EMAIL", "SMS"] as const;
export const audienceOptions = ["STUDENT", "PARENT", "BOTH"] as const;

export const sendSchema = z.object({
  subject: z.string().min(2).max(200),
  body: z.string().min(2).max(5000),
  channel: z.enum(channelOptions).default("INAPP"),
  audience: z.enum(audienceOptions).default("BOTH"),
  // Targeting
  studentIds: z.array(z.string()).optional(),
  sectionId: z.string().optional().nullable(),
  classId: z.string().optional().nullable(),
});

export type SendInput = z.infer<typeof sendSchema>;

async function resolveRecipients(input: SendInput): Promise<string[]> {
  // Collect Student rows
  const where: import("@prisma/client").Prisma.StudentWhereInput = { deletedAt: null };
  if (input.studentIds && input.studentIds.length > 0) {
    where.id = { in: input.studentIds };
  } else if (input.sectionId) {
    where.enrollments = { some: { sectionId: input.sectionId } };
  } else if (input.classId) {
    where.enrollments = { some: { section: { classId: input.classId } } };
  }

  const students = await db.student.findMany({
    where,
    include: {
      user: { select: { id: true } },
      guardians: { include: { parent: { include: { user: { select: { id: true } } } } } },
    },
  });

  const userIds = new Set<string>();
  for (const s of students) {
    if (input.audience === "STUDENT" || input.audience === "BOTH") {
      if (s.user?.id) userIds.add(s.user.id);
    }
    if (input.audience === "PARENT" || input.audience === "BOTH") {
      for (const g of s.guardians) {
        if (g.parent.user?.id) userIds.add(g.parent.user.id);
      }
    }
  }
  return [...userIds];
}

export async function sendCommunication(input: SendInput) {
  const recipientIds = await resolveRecipients(input);
  if (recipientIds.length === 0) {
    throw new Error("No recipients matched the targeting filters");
  }

  const notification = await db.notification.create({
    data: {
      channel: input.channel as NotificationChannel,
      subject: input.subject,
      body: input.body,
      status: input.channel === "INAPP" ? "SENT" : "PENDING",
      sentAt: input.channel === "INAPP" ? new Date() : null,
      recipients: {
        create: recipientIds.map((userId) => ({ userId })),
      },
    },
  });

  await recordAudit({
    action: "communication.send",
    entity: "Notification",
    entityId: notification.id,
    after: {
      subject: input.subject,
      channel: input.channel,
      audience: input.audience,
      recipients: recipientIds.length,
    },
  });

  return { id: notification.id, recipients: recipientIds.length };
}

export async function listRecentCommunications(limit = 50) {
  return db.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { _count: { select: { recipients: true } } },
  });
}
