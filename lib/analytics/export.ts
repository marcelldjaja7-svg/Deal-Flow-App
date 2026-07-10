import PDFDocument from "pdfkit";

import { getAnalyticsData } from "@/lib/analytics/service";
import { formatCurrency } from "@/lib/format";

export async function renderAnalyticsPdfBuffer(periodDays = 90): Promise<Buffer> {
  const data = await getAnalyticsData(periodDays);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(20).text("Deal Flow — Analytics Report", { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor("#666");
    doc.text(`Generated: ${new Date(data.generatedAt).toLocaleString()}`);
    doc.text(`Period: last ${periodDays} days`);
    doc.fillColor("#000");

    doc.moveDown().fontSize(14).text("Pipeline Velocity");
    for (const row of data.pipelineVelocity) {
      if (row.sampleSize > 0) {
        doc.fontSize(10).text(
          `${row.label}: ${row.avgDays} avg days (n=${row.sampleSize})`,
        );
      }
    }
    if (data.bottleneck) {
      doc.text(
        `Bottleneck: ${data.bottleneck.label} (${data.bottleneck.avgDays} days)`,
      );
    }

    doc.moveDown().fontSize(14).text("Open Pipeline Funnel");
    for (const row of data.funnel) {
      if (row.count > 0) {
        doc.fontSize(10).text(
          `${row.label}: ${row.count} deals — ${formatCurrency(row.value)}`,
        );
      }
    }

    doc.moveDown().fontSize(14).text("Win / Loss");
    doc.fontSize(10).text(
      `Won: ${data.winLoss.won} · Lost: ${data.winLoss.lost} · Rate: ${data.winLoss.winRate}%`,
    );
    for (const r of data.winLoss.lostReasons) {
      doc.text(`  ${r.label}: ${r.count}`);
    }

    doc.moveDown().fontSize(14).text("Backlog Aging");
    for (const b of data.agingBuckets) {
      doc.fontSize(10).text(`${b.label}: ${b.count} items`);
    }

    doc.moveDown().fontSize(14).text("Supplier Scorecard");
    for (const s of data.supplierScorecard.slice(0, 12)) {
      doc.fontSize(10).text(
        `${s.supplierName}: ${s.totalItems} items, on-time ${s.onTimePercent ?? "—"}%`,
      );
    }

    doc.end();
  });
}

export async function renderAnalyticsHtml(periodDays = 90) {
  const data = await getAnalyticsData(periodDays);
  const velocityRows = data.pipelineVelocity
    .filter((r) => r.sampleSize > 0)
    .map(
      (r) =>
        `<tr><td>${r.label}</td><td>${r.avgDays}</td><td>${r.sampleSize}</td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Analytics</title>
<style>body{font-family:system-ui,sans-serif;padding:32px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:8px}</style></head><body>
<h1>Deal Flow Analytics</h1><p>Last ${periodDays} days</p>
<h2>Pipeline Velocity</h2><table><tr><th>Stage</th><th>Avg Days</th><th>n</th></tr>${velocityRows}</table>
<h2>Win/Loss</h2><p>${data.winLoss.won} won, ${data.winLoss.lost} lost (${data.winLoss.winRate}%)</p>
</body></html>`;
}
