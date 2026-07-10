# Deal Flow — ERP Sales & Deals Tracker

A professional web application for tracking sales pipelines, managing deals, monitoring supplier procurement, and analyzing deal flow — with seamless Excel integration.

**Repository:** [github.com/marcelldjaja7-svg/Deal-Flow-App](https://github.com/marcelldjaja7-svg/Deal-Flow-App)

This repository includes a structured **instruction document set** that Cursor (or any developer) can follow to build and extend the app. The docs define product requirements, UI specifications, data model, integrations, and phased delivery — with full prose, acceptance criteria, and tables.

## Overview

Deal Flow elevates Excel-based sales tracking into a structured, analytics-ready system. The **MVP is complete** and ready for daily use. It maintains compatibility with your existing Excel workflow while providing:

- **Deal management** — Excel-aligned table and kanban views, CRUD, line items, detail slide-over (6-stage `progress`; no separate deal status field)
- **Master data** — Customer and supplier directories with order received / orders given rollups
- **Supplier pipeline** — Per-deal tracking, global pipeline view, derived procurement state on deal detail
- **Backlog** — Single write path; queue blocked deals; promote back to active pipeline with consistency checks
- **Deliveries** — Overdue, due-this-week, and due-next-week severity bands; supplier ETA / stuck risk flags
- **Dashboard** — KPIs, pipeline funnel, brand breakdown, won/lost trend, attention queues
- **Excel integration** — Multi-sheet XLSX import/export (deals, customers, suppliers, pipeline, backlog, deliveries, products, line items)
- **Email reports** — Send pipeline report on demand via Resend (Settings + Dashboard)

The UI blends enterprise information density (SAP Fiori) with consumer-grade clarity (Apple).

## MVP Feature Summary

| Area | Route | Status |
|------|-------|--------|
| Dashboard | `/` | KPIs, funnel, top deals, needs attention, supplier summary, recent activity |
| Deals | `/deals` | Table (Excel columns) + kanban, CRUD, bulk progress, detail panel |
| Customers | `/customers` | Master data grouped by company with orders received analytics |
| Suppliers (directory) | `/supplier-directory` | Master data with orders given / PO rollups |
| Products | `/products` | Product catalog with qty sold, revenue, and deal rollups |
| Supplier pipeline | `/suppliers` | Global procurement items with status filters |
| Backlog | `/backlog` | Queue, promote, remove |
| Deliveries | `/deliveries` | Severity bands, supplier risk, 7/14/30-day window |
| Analytics | `/analytics` | Pipeline velocity, win/loss, backlog aging, supplier scorecard, PDF export |
| Settings | `/settings` | Multi-sheet Excel, email + WhatsApp reports, LAN/mobile guide |

### Deals table columns (Excel-aligned)

Company Name · PIC · Contact Tel · Contact Email · Project Location · Inquiry · Brand · Qty · Amount · Total Amount · Progress · Customer PO · Delivery Status

Supplier PO numbers are exported on a separate column/sheet — they are never mixed with the customer PO on the deal record.

## Cross-tab integration

Deals, Backlog, Supplier, and Deliveries are **projections of one deal aggregate**. Backlog and supplier data annotate deals; commercial fields (`dealTotal`, customer PO, line items) live on the deal only. Tabs join by `dealId`, not company name.

Key rules (see [Tab Integration](docs/TAB_INTEGRATION.md)):

- **Progress-only workflow** — `inquiry` → `quote` → `order_received` → `on_delivery` → `delivered` / `lost`
- **Backlog** — active `BacklogItem` is source of truth; `isBacklogged` is a cache written only in `lib/backlog/service.ts`
- **PO separation** — `Deal.poNumber` = customer PO; `SupplierPipelineItem.poNumber` = our PO to supplier
- **Atomic totals** — `dealTotal` recalculated inside the same transaction as line-item mutations
- **Delete guardrails** — deals with issued supplier POs (`po_issued`+) cannot be deleted

Cursor agents: attach `.cursor/rules/tab-integration.mdc` or `docs/TAB_INTEGRATION.md` when editing deal/backlog/supplier/delivery code.

## Documentation

| Document | Description |
|----------|-------------|
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md) | Features, workflows, acceptance criteria, and glossary |
| [Tab Integration](docs/TAB_INTEGRATION.md) | Cross-tab consistency: Deals · Backlog · Supplier · Deliveries |
| [Design System](docs/DESIGN_SYSTEM.md) | SAP × Apple visual language, components, and screen layouts |
| [Data Model](docs/DATA_MODEL.md) | Database schema, Excel column mapping, and validation rules |
| [Integrations](docs/INTEGRATIONS.md) | Excel sync, email reports, WhatsApp, and scheduled jobs |
| [Roadmap](docs/ROADMAP.md) | Phased delivery plan: MVP ✅ → v1.1 → v1.2 → v2 |

## Tech Stack

**Implemented:**

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Backend | Next.js API routes |
| Database | SQLite (local dev), PostgreSQL-ready schema |
| ORM | Prisma 7 with `@prisma/adapter-better-sqlite3` |
| Excel | SheetJS (`xlsx`) for import/export |
| Email | Resend API (on-demand pipeline reports) |

**Suggested stack (non-binding, from original spec):** Next.js or React + Node API, PostgreSQL or SQLite, Tailwind + shadcn/ui for design system speed.

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Development Setup

```bash
git clone https://github.com/marcelldjaja7-svg/Deal-Flow-App.git
cd Deal-Flow-App

npm install
cp .env.example .env

npm run db:push    # or npm run db:migrate
npm run db:seed    # notification settings + sample deals/suppliers
npm run dev        # or: npm run dev:lan (prints phone URLs)
```

Open [http://localhost:3000](http://localhost:3000) on your laptop.

### Laptop + phone on the same Wi‑Fi

The dev server listens on all interfaces (`0.0.0.0`), so your phone can reach it over your local network:

1. On your **laptop**, run `npm run dev` (or `npm run dev:lan` to print URLs in the terminal)
2. Open **Settings → Local & Mobile Access** — copy the phone URL shown there
3. On your **phone** (same Wi‑Fi), paste that URL in Safari or Chrome (e.g. `http://192.168.1.10:3000`)
4. Set `APP_URL` in `.env` to the phone URL so email report links work from mobile

If the phone cannot connect, allow port **3000** through your laptop firewall (macOS: System Settings → Network → Firewall).

For richer sample data (line items, backlog, deliveries):

```bash
npm run db:reset
```

### Database Commands

| Command | Description |
|---------|-------------|
| `npm run db:migrate` | Create and apply migrations |
| `npm run db:push` | Push schema changes without migration (dev) |
| `npm run db:seed` | Seed settings and sample data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Reset database and re-seed |
| `npm run verify:integration` | Run tab-integration acceptance checks (procurement, delivery risk) |

Local development uses **SQLite** (`file:./prisma/dev.db`). For production, set `DATABASE_URL` to PostgreSQL in `.env`.

### Environment Variables

```env
DATABASE_URL="file:./prisma/dev.db"
APP_URL=http://localhost:3000

# Email reports (optional — required to send reports)
RESEND_API_KEY=re_xxxx
EMAIL_FROM=summary@yourdomain.com
```

See [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) for full integration details.

## Project Structure

```
├── app/
│   ├── (dashboard)/          # Pages: dashboard, deals, customers, suppliers, etc.
│   └── api/                    # REST API routes
├── components/
│   ├── deals/                  # Deals table, kanban, detail panel, forms
│   ├── customers/              # Customer master data view
│   ├── products/               # Product catalog with sales rollups
│   ├── supplier-directory/     # Supplier master data view
│   ├── dashboard/              # Dashboard widgets, email report button
│   ├── layout/                 # App shell, sidebar (Deal Flow)
│   └── shared/                 # Buttons, inputs, pills, modals
├── lib/
│   ├── deals/                  # Deal services, validation, serialization, procurement rollup
│   ├── backlog/                # Backlog service + isBacklogged consistency
│   ├── deliveries/             # Upcoming deliveries + supplier risk
│   ├── customers/              # Customer master data aggregation
│   ├── products/               # Product master data + sales analytics
│   ├── supplier-masters/       # Supplier directory + pipeline rollups
│   ├── dashboard/              # Dashboard analytics queries
│   ├── email/                  # Report generation and Resend delivery
│   └── excel/                  # XLSX import/export
├── .cursor/rules/              # Cursor agent rules (e.g. tab-integration.mdc)
├── scripts/
│   └── verify-tab-integration.ts
├── prisma/
│   ├── schema.prisma           # Full MVP schema
│   ├── migrations/
│   └── seed.ts
└── docs/                       # Product & design documentation
```

## Roadmap Summary

| Phase | Focus | Status |
|-------|-------|--------|
| **MVP** | Core tracker with master data, analytics dashboard, XLSX, email reports | **Complete** |
| **v1.1** | Cloud Excel sync, scheduled email summaries | Planned |
| **v1.2** | WhatsApp, analytics page, saved views, PDF export, deal pipeline + tab integration | **Complete** |
| **v2** | Multi-user, roles, audit trail, attachments | Planned |

See [docs/ROADMAP.md](docs/ROADMAP.md) for detailed feature lists per phase.

## Using These Instructions with Cursor

Attach the relevant docs as context when building features:

```
@docs/TAB_INTEGRATION.md
Keep backlog, supplier, and deal totals consistent when changing line items.

@docs/PRODUCT_REQUIREMENTS.md
Implement the backlog promote workflow per acceptance criteria.

@docs/DESIGN_SYSTEM.md @docs/DATA_MODEL.md
Build the deal detail slide-over with line items and supplier pipeline.

@docs/INTEGRATIONS.md
Add cloud Excel two-way sync with Microsoft Graph OAuth.

@docs/ROADMAP.md
Pick the next v2 sprint items and implement in order.
```

### Key assumptions (from spec)

- **Excel:** Cloud two-way sync (Microsoft Graph for OneDrive/SharePoint) as primary path; XLSX import/export as fallback
- **Users:** Single-user first; team mode (roles, audit trail) in v2
- **Notifications:** Email via Resend/SendGrid; WhatsApp via Twilio or Meta Cloud API (business verification required)

## License

TBD
