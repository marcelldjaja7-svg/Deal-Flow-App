import { gatherReportData } from "@/lib/email/report";
import prisma from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/format";

export function renderWhatsAppSummary(
  data: Awaited<ReturnType<typeof gatherReportData>>,
  appUrl: string,
) {
  const { dashboard } = data;
  const lines = [
    `📊 Daily Pipeline Summary — ${formatDate(data.generatedAt)}`,
    "",
    `Pipeline: ${dashboard.kpis.openDeals.count} open (${formatCurrency(dashboard.kpis.openDeals.value)})`,
    `Won this month: ${dashboard.kpis.wonThisMonth.count} (${formatCurrency(dashboard.kpis.wonThisMonth.value)})`,
    `Win rate (90d): ${dashboard.kpis.winRate}%`,
    "",
  ];

  if (dashboard.upcomingDeliveries.length > 0) {
    lines.push("⚠️ Deliveries:");
    for (const d of dashboard.upcomingDeliveries.slice(0, 5)) {
      lines.push(
        `- ${d.companyName} due ${formatDate(d.expectedDeliveryDate)} (${d.etaLabel})`,
      );
    }
    lines.push("");
  }

  lines.push(
    `📦 Deliveries: ${dashboard.kpis.inDelivery} on delivery`,
    `🏭 Suppliers: ${dashboard.kpis.activeSuppliers} active items`,
    "",
    `→ ${appUrl}`,
  );

  return lines.join("\n").slice(0, 1600);
}

async function getWhatsAppConfig() {
  const settings = await prisma.notificationSettings.findFirst();
  return {
    enabled: settings?.whatsappEnabled ?? false,
    toNumber: settings?.whatsappNumber,
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    from: process.env.TWILIO_WHATSAPP_FROM,
  };
}

export async function sendWhatsAppSummary() {
  const config = await getWhatsAppConfig();

  if (!config.enabled) {
    return { success: false as const, error: "WhatsApp notifications are disabled." };
  }
  if (!config.toNumber) {
    return { success: false as const, error: "Add a WhatsApp number in Settings." };
  }
  if (!config.accountSid || !config.authToken || !config.from) {
    return {
      success: false as const,
      error:
        "Configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_WHATSAPP_FROM.",
    };
  }

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const data = await gatherReportData();
  const body = renderWhatsAppSummary(data, appUrl);

  const to = config.toNumber.startsWith("whatsapp:")
    ? config.toNumber
    : `whatsapp:${config.toNumber}`;
  const from = config.from.startsWith("whatsapp:")
    ? config.from
    : `whatsapp:${config.from}`;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`;
  const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString(
    "base64",
  );

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ From: from, To: to, Body: body }),
    });

    if (!response.ok) {
      const errText = await response.text();
      await prisma.notificationLog.create({
        data: {
          type: "daily_summary",
          date: new Date(),
          channel: "whatsapp",
          status: "failed",
          errorMessage: errText.slice(0, 500),
        },
      });
      return { success: false as const, error: "Twilio rejected the message." };
    }

    await prisma.notificationLog.create({
      data: {
        type: "daily_summary",
        date: new Date(),
        channel: "whatsapp",
        status: "success",
      },
    });

    return { success: true as const, message: body };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await prisma.notificationLog.create({
      data: {
        type: "daily_summary",
        date: new Date(),
        channel: "whatsapp",
        status: "failed",
        errorMessage: message,
      },
    });
    return { success: false as const, error: "Failed to send WhatsApp message." };
  }
}

export async function getWhatsAppPreview() {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const data = await gatherReportData();
  return renderWhatsAppSummary(data, appUrl);
}
