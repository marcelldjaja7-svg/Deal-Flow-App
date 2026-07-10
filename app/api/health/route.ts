import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const [dealCount, supplierCount, backlogCount] = await Promise.all([
      prisma.deal.count(),
      prisma.supplierPipelineItem.count(),
      prisma.backlogItem.count({ where: { resolvedAt: null } }),
    ]);

    return NextResponse.json({
      status: "ok",
      database: "connected",
      counts: {
        deals: dealCount,
        supplierPipelineItems: supplierCount,
        activeBacklogItems: backlogCount,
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
