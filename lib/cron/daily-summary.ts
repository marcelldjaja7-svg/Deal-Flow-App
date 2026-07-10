import prisma from "@/lib/prisma";
import { sendPipelineReport } from "@/lib/email/service";

function getZonedParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const pick = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  return {
    hour: pick("hour"),
    minute: pick("minute"),
    year: pick("year"),
    month: pick("month"),
    day: pick("day"),
  };
}

export function isSummaryTimeDue(
  summaryTime: string,
  timezone: string,
  now = new Date(),
) {
  const [targetHour, targetMinute] = summaryTime.split(":").map((v) => v.padStart(2, "0"));
  const zoned = getZonedParts(now, timezone || "UTC");
  return zoned.hour === targetHour && zoned.minute === targetMinute;
}

export async function wasDailySummarySentToday(channel: "email" | "whatsapp") {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const existing = await prisma.notificationLog.findFirst({
    where: {
      type: "daily_summary",
      channel,
      status: "success",
      date: { gte: todayStart },
    },
  });

  return Boolean(existing);
}

export async function runDailySummaryCron(options?: { force?: boolean }) {
  const settings = await prisma.notificationSettings.findFirst();

  if (!settings) {
    return { skipped: true as const, reason: "no_settings" };
  }

  if (!options?.force) {
    if (!isSummaryTimeDue(settings.summaryTime, settings.timezone)) {
      return { skipped: true as const, reason: "not_scheduled_time" };
    }
    if (await wasDailySummarySentToday("email")) {
      return { skipped: true as const, reason: "already_sent_today" };
    }
  }

  if (!settings.emailEnabled) {
    return { skipped: true as const, reason: "email_disabled" };
  }

  const result = await sendPipelineReport();
  return { skipped: false as const, ...result };
}
