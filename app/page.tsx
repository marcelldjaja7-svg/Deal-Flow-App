import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [dealCount, openDeals] = await Promise.all([
    prisma.deal.count(),
    prisma.deal.count({ where: { status: "open", isBacklogged: false } }),
  ]);

  return (
    <div className="min-h-screen bg-[#F5F5F7]">
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
        <div className="space-y-2">
          <p className="text-sm font-medium text-[#6E6E73]">ERP Sales & Deals Tracker</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1D1D1F]">
            MVP foundation ready
          </h1>
          <p className="text-base text-[#6E6E73]">
            Next.js and Prisma are configured with the MVP database schema from{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-sm">docs/DATA_MODEL.md</code>.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E8E8ED] bg-white p-5 shadow-sm">
            <p className="text-sm text-[#6E6E73]">Total deals</p>
            <p className="mt-1 text-3xl font-semibold text-[#1D1D1F]">{dealCount}</p>
          </div>
          <div className="rounded-xl border border-[#E8E8ED] bg-white p-5 shadow-sm">
            <p className="text-sm text-[#6E6E73]">Open pipeline</p>
            <p className="mt-1 text-3xl font-semibold text-[#1D1D1F]">{openDeals}</p>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8E8ED] bg-white p-5 shadow-sm">
          <h2 className="text-base font-medium text-[#1D1D1F]">Database tables</h2>
          <ul className="mt-3 space-y-1 text-sm text-[#6E6E73]">
            <li>deals, deal_line_items, supplier_pipeline_items</li>
            <li>backlog_items, deal_activities, stage_history</li>
            <li>sync_logs, notification_settings, excel_connections</li>
            <li>saved_views, notification_logs</li>
          </ul>
        </div>

        <div className="flex flex-wrap gap-3 text-sm">
          <a
            className="rounded-lg bg-[#0071E3] px-4 py-2 font-medium text-white hover:bg-[#0077ED]"
            href="/api/health"
          >
            API health check
          </a>
          <span className="rounded-lg border border-[#D2D2D7] bg-white px-4 py-2 text-[#6E6E73]">
            Run <code className="text-[#1D1D1F]">npm run db:studio</code> to browse data
          </span>
        </div>
      </main>
    </div>
  );
}
