import prisma from "@/lib/prisma";

export async function listNotificationLogs(limit = 20) {
  return prisma.notificationLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
