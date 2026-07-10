import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const [dealCount, supplierCount, deliveryCount] = await Promise.all([
      prisma.deal.count(),
      prisma.supplierPipelineItem.count(),
      prisma.deal.count({
        where: {
          progress: "po_received",
          customerDeliveryStatus: { not: "delivered" },
        },
      }),
    ]);

    return NextResponse.json({
      status: "ok",
      database: "connected",
      counts: {
        deals: dealCount,
        supplierPipelineItems: supplierCount,
        activeDeliveries: deliveryCount,
      },
    });
  } catch (error) {
    console.error("Health check failed:", error);
    return NextResponse.json(
      { status: "error", database: "disconnected" },
      { status: 500 },
    );
  }
}
