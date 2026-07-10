import prisma from "@/lib/prisma";

import { gatherReportData, renderReportEmail } from "@/lib/email/report";
import { formatDate } from "@/lib/format";

function parseRecipients(value: string | null | undefined) {
  if (!value) return [];
  return value
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

async function getEmailConfig() {
  const settings = await prisma.notificationSettings.findFirst();
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "onboarding@resend.dev";

  return {
    settings,
    apiKey,
    from,
    recipients: parseRecipients(settings?.emailRecipients),
    enabled: settings?.emailEnabled ?? false,
  };
}

export async function sendPipelineReport() {
  const config = await getEmailConfig();

  if (!config.enabled) {
    return {
      success: false as const,
      error: "Email notifications are disabled in Settings.",
    };
  }

  if (config.recipients.length === 0) {
    return {
      success: false as const,
      error: "Add at least one email recipient in Settings.",
    };
  }

  if (!config.apiKey) {
    return {
      success: false as const,
      error: "RESEND_API_KEY is not configured. Add it to your environment.",
    };
  }

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const data = await gatherReportData();
  const html = renderReportEmail(data, appUrl);
  const subject = `Pipeline Report — ${formatDate(data.generatedAt)}`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: config.recipients,
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      await prisma.notificationLog.create({
        data: {
          type: "daily_summary",
          date: new Date(),
          channel: "email",
          status: "failed",
          errorMessage: body.slice(0, 500),
        },
      });
      return {
        success: false as const,
        error: "Email provider rejected the request. Check RESEND_API_KEY and EMAIL_FROM.",
      };
    }

    await prisma.notificationLog.create({
      data: {
        type: "daily_summary",
        date: new Date(),
        channel: "email",
        status: "success",
      },
    });

    return {
      success: true as const,
      recipients: config.recipients,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await prisma.notificationLog.create({
      data: {
        type: "daily_summary",
        date: new Date(),
        channel: "email",
        status: "failed",
        errorMessage: message,
      },
    });
    return { success: false as const, error: "Failed to send email report." };
  }
}

export async function getReportPreview() {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const data = await gatherReportData();
  return {
    html: renderReportEmail(data, appUrl),
    generatedAt: data.generatedAt,
  };
}

export async function getNotificationSettings() {
  const settings = await prisma.notificationSettings.findFirst();
  if (!settings) {
    return {
      emailEnabled: true,
      emailRecipients: "",
      whatsappEnabled: false,
      whatsappNumber: "",
      summaryTime: "08:00",
      timezone: "UTC",
    };
  }

  return {
    emailEnabled: settings.emailEnabled,
    emailRecipients: settings.emailRecipients ?? "",
    whatsappEnabled: settings.whatsappEnabled,
    whatsappNumber: settings.whatsappNumber ?? "",
    summaryTime: settings.summaryTime,
    timezone: settings.timezone,
  };
}

export async function updateNotificationSettings(input: {
  emailEnabled?: boolean;
  emailRecipients?: string;
  whatsappEnabled?: boolean;
  whatsappNumber?: string;
  summaryTime?: string;
  timezone?: string;
}) {
  const existing = await prisma.notificationSettings.findFirst();

  if (existing) {
    const updated = await prisma.notificationSettings.update({
      where: { id: existing.id },
      data: {
        emailEnabled: input.emailEnabled ?? existing.emailEnabled,
        emailRecipients:
          input.emailRecipients !== undefined
            ? input.emailRecipients
            : existing.emailRecipients,
        whatsappEnabled: input.whatsappEnabled ?? existing.whatsappEnabled,
        whatsappNumber:
          input.whatsappNumber !== undefined
            ? input.whatsappNumber
            : existing.whatsappNumber,
        summaryTime: input.summaryTime ?? existing.summaryTime,
        timezone: input.timezone ?? existing.timezone,
      },
    });
    return {
      emailEnabled: updated.emailEnabled,
      emailRecipients: updated.emailRecipients ?? "",
      whatsappEnabled: updated.whatsappEnabled,
      whatsappNumber: updated.whatsappNumber ?? "",
      summaryTime: updated.summaryTime,
      timezone: updated.timezone,
    };
  }

  const created = await prisma.notificationSettings.create({
    data: {
      emailEnabled: input.emailEnabled ?? true,
      emailRecipients: input.emailRecipients ?? "",
      whatsappEnabled: input.whatsappEnabled ?? false,
      whatsappNumber: input.whatsappNumber ?? "",
      summaryTime: input.summaryTime ?? "08:00",
      timezone: input.timezone ?? "UTC",
    },
  });

  return {
    emailEnabled: created.emailEnabled,
    emailRecipients: created.emailRecipients ?? "",
    whatsappEnabled: created.whatsappEnabled,
    whatsappNumber: created.whatsappNumber ?? "",
    summaryTime: created.summaryTime,
    timezone: created.timezone,
  };
}
