# Deal Flow — ERP Sales & Deals Tracker

A professional web application for tracking sales pipelines, managing deals, monitoring supplier coverage and margin, and analyzing deal flow — with seamless Excel integration.

**Repository:** [github.com/marcelldjaja7-svg/Deal-Flow-App](https://github.com/marcelldjaja7-svg/Deal-Flow-App)

## Overview

Deal Flow elevates Excel-based sales tracking into a structured, analytics-ready system. The **MVP is complete** and ready for daily use. It maintains compatibility with your existing Excel workflow while providing:

- **Deal management** — Excel-aligned table and kanban views, CRUD, line items, detail slide-over (5-stage `progress` + 3-value customer delivery status)
- **Master data** — Customer and supplier directories; product catalog with averaged unit cost
- **Supplier pipeline** — Per-supplier deal rows with GPM (unit cost from Products master, matched by category)
- **Deliveries** — PO Received deals with expected delivery date, ETA, PIC, location, and line items
- **Dashboard** — KPIs, pipeline funnel, brand breakdown, won/lost trend, attention queues
- **Excel integration** — Multi-sheet XLSX import/export (deals, customers, suppliers, pipeline, deliveries, products, line items)
- **Email reports** — Send pipeline report on demand via Resend (Settings + Dashboard)

The UI blends enterprise information density (SAP Fiori) with consumer-grade clarity (Apple).

## MVP Feature Summary

| Area | Route | Status |
|------|-------|--------|
| Dashboard | `/` | KPIs, funnel, top deals, needs attention, deliveries preview, recent activity |
| Deals | `/deals` | Table (Excel columns) + kanban, CRUD, bulk progress, detail panel |
| Customers | `/customers` | Master data grouped by company with orders received analytics |
| Suppliers (directory) | `/supplier-directory` | Master data with pipeline allocation rollups |
| Products | `/products` | Product catalog with unit cost (avg), qty sold, revenue |
| Supplier pipeline | `/suppliers` | GPM view: supplier × item × deal with margin columns |
| Deliveries | `/deliveries` | Expected date, ETA, delivery status, deal contact & items |
| Analytics | `/analytics` | Pipeline velocity, win/loss, supplier coverage, PDF export |
| Settings | `/settings` | Multi-sheet Excel, email + WhatsApp reports, LAN/mobile guide |

### Deals table columns (Excel-aligned)

Company Name · PIC · Contact Tel · Contact Email · Project Location · Inquiry · Brand · Qty · Amount · Total Amount · Progress · Customer PO · Delivery Status

Supplier PO numbers are exported on a separate column/sheet — they are never mixed with the customer PO on the deal record.

## Workflow model (v1.4.1)

| Layer | Values | Where edited |
|-------|--------|--------------|
| **Deal progress** | Inquiry, Quote, PO Received, No Response, Done | Deals tab |
| **Customer delivery status** | Preparing Item, To Be Delivered, Delivered | Deals tab (PO Received / Done deals) |
| **Dates** | Inquiry Date, PO Date (with delivery section), Expected Delivery Date (+ auto ETA) | Deals tab |
| **Supplier allocation** | Supplier + Category (matches line-item categories) | Edit Deal → Suppliers |
| **Unit cost** | Averaged in Products master (`costPrice`) | Products tab |

See [Tab Integration](docs/TAB_INTEGRATION.md) for cross-tab rules.

## Cross-tab integration

Deals, Supplier Pipeline, and Deliveries are **projections of one deal aggregate**. Commercial fields (`dealTotal`, customer PO, line items) live on the deal only. Tabs join by `dealId`, not company name.

Key rules:

- **Progress** — `inquiry` → `quote` → `po_received` / `no_response` / `done`
- **Delivery** — 3-value `customerDeliveryStatus` + `expectedDeliveryDate` on PO Received deals; Deliveries overview shows date buckets and status counts
- **PO separation** — `Deal.poNumber` = customer PO; optional `SupplierPipelineItem.poNumber` = our PO to supplier
- **Atomic totals** — `dealTotal` recalculated inside the same transaction as line-item mutations
- **Supplier pipeline GPM** — unit cost from `ProductMaster.costPrice`; rows match supplier category to line-item product category

Cursor agents: attach `.cursor/rules/tab-integration.mdc` or `docs/TAB_INTEGRATION.md` when editing deal/supplier/delivery code.

## Documentation

| Document | Description |
|----------|-------------|
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md) | Features, workflows, acceptance criteria, and glossary |
| [Tab Integration](docs/TAB_INTEGRATION.md) | Cross-tab consistency: Deals · Supplier Pipeline · Deliveries |
| [Design System](docs/DESIGN_SYSTEM.md) | SAP × Apple visual language, components, and screen layouts |
| [Data Model](docs/DATA_MODEL.md) | Database schema, Excel column mapping, and validation rules |
| [Integrations](docs/INTEGRATIONS.md) | Excel sync, email reports, WhatsApp, and scheduled jobs |
| [Roadmap](docs/ROADMAP.md) | Phased delivery plan: MVP → v1.4 workflow simplification |

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Backend | Next.js API routes |
| Database | SQLite (local dev), PostgreSQL-ready schema |
| ORM | Prisma 7 with `@prisma/adapter-better-sqlite3` |
| Excel | SheetJS (`xlsx`) for import/export |
| Email | Resend API (on-demand pipeline reports) |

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

npm run db:migrate   # apply migrations (includes workflow simplification)
npm run db:seed      # Ensure products, suppliers, and demo deals (skips existing companies)
SEED_DEMO=true npm run db:seed   # Clear deals and reload full best-practice demo dataset
npm run dev          # or: npm run dev:lan (prints phone URLs)
```

Open [http://localhost:3000](http://localhost:3000) on your laptop.

### Laptop + phone on the same Wi‑Fi

The dev server listens on all interfaces (`0.0.0.0`), so your phone can reach it over your local network:

1. On your **laptop**, run `npm run dev` (or `npm run dev:lan` to print URLs in the terminal)
2. Open **Settings → Local & Mobile Access** — copy the phone URL shown there
3. On your **phone** (same Wi‑Fi), paste that URL in Safari or Chrome (e.g. `http://192.168.1.10:3000`)
4. Set `APP_URL` in `.env` to the phone URL so email report links work from mobile

For a clean database with sample data:

```bash
npm run db:reset
```

### Database Commands

| Command | Description |
|---------|-------------|
| `npm run db:migrate` | Create and apply migrations |
| `npm run db:push` | Push schema changes without migration (dev) |
| `npm run db:seed` | Ensure demo products, suppliers, and deals |
| `SEED_DEMO=true npm run db:seed` | Reset deals and load full demo dataset |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Reset database and re-seed |
| `npm run verify:integration` | Run workflow acceptance checks (progress, ETA) |
| `npm run build` | Production build + typecheck |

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
│   ├── suppliers/              # Supplier pipeline GPM table
│   ├── deliveries/             # Deliveries linked to deals
│   ├── products/               # Product catalog with unit cost
│   └── shared/                 # Buttons, inputs, pills, modals
├── lib/
│   ├── deals/                  # Deal services, validation, delivery ETA
│   ├── suppliers/              # Supplier pipeline GPM rollup
│   ├── deliveries/             # Upcoming deliveries from deal fields
│   ├── products/               # Product master + cost averaging
│   └── excel/                  # XLSX import/export
├── .cursor/rules/              # Cursor agent rules (tab-integration.mdc)
├── scripts/verify-tab-integration.ts
├── prisma/schema.prisma
└── docs/
```

## Roadmap Summary

| Phase | Focus | Status |
|-------|-------|--------|
| **MVP** | Core tracker with master data, dashboard, XLSX, email reports | **Complete** |
| **v1.2–v1.3** | Analytics, tab integration, procurement rollup | **Complete** (superseded in v1.4) |
| **v1.4.1** | Done progress, 3-value delivery status, pipeline dedup, deliveries KPI layout | **Complete** |
| **v2** | Multi-user, roles, audit trail, attachments | Planned |

See [docs/ROADMAP.md](docs/ROADMAP.md) for detailed feature lists per phase.

## License

TBD
