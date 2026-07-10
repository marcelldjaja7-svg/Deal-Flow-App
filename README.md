# Deal Flow

A professional web application for tracking sales pipelines, managing deals, monitoring supplier procurement, and analyzing deal flow — with seamless Excel integration.

**Repository:** [github.com/marcelldjaja7-svg/Cursor---Sales-and-Deal-Tracker](https://github.com/marcelldjaja7-svg/Cursor---Sales-and-Deal-Tracker)

## Overview

Deal Flow elevates Excel-based sales tracking into a structured, analytics-ready system. The **MVP is complete** and ready for daily use. It maintains compatibility with your existing Excel workflow while providing:

- **Deal management** — Excel-aligned table and kanban views, CRUD, line items, detail slide-over
- **Master data** — Customer and supplier directories with order received / orders given rollups
- **Supplier pipeline** — Per-deal tracking and global pipeline view
- **Backlog** — Queue blocked deals; promote back to active pipeline
- **Deliveries** — Overdue, due-this-week, and due-next-week severity bands
- **Dashboard** — KPIs, pipeline funnel, brand breakdown, won/lost trend, attention queues
- **Excel integration** — XLSX import/export matching workbook column layout
- **Email reports** — Send pipeline report on demand via Resend (Settings + Dashboard)

The UI blends enterprise information density (SAP Fiori) with consumer-grade clarity (Apple).

## MVP Feature Summary

| Area | Route | Status |
|------|-------|--------|
| Dashboard | `/` | KPIs, funnel, top deals, needs attention, supplier summary, recent activity |
| Deals | `/deals` | Table (Excel columns) + kanban, CRUD, bulk progress, detail panel |
| Customers | `/customers` | Master data grouped by company with orders received analytics |
| Suppliers (directory) | `/supplier-directory` | Master data with orders given / PO rollups |
| Supplier pipeline | `/suppliers` | Global procurement items with status filters |
| Backlog | `/backlog` | Queue, promote, remove |
| Deliveries | `/deliveries` | Severity bands, 7/14/30-day window |
| Settings | `/settings` | Excel import/export, email recipients, send report |

### Deals table columns (Excel-aligned)

Company Name · PIC · Contact Tel · Contact Email · Project Location · Inquiry · Brand · Qty · Amount · Total Amount · Deal Status · PO Number · Delivery Status

## Documentation

| Document | Description |
|----------|-------------|
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md) | Features, workflows, acceptance criteria, and glossary |
| [Design System](docs/DESIGN_SYSTEM.md) | SAP × Apple visual language, components, and screen layouts |
| [Data Model](docs/DATA_MODEL.md) | Database schema, Excel column mapping, and validation rules |
| [Integrations](docs/INTEGRATIONS.md) | Excel sync, email reports, WhatsApp, and scheduled jobs |
| [Roadmap](docs/ROADMAP.md) | Phased delivery plan: MVP ✅ → v1.1 → v1.2 → v2 |

## Tech Stack (Implemented)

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
git clone https://github.com/marcelldjaja7-svg/Cursor---Sales-and-Deal-Tracker.git
cd Cursor---Sales-and-Deal-Tracker

npm install
cp .env.example .env

npm run db:push    # or npm run db:migrate
npm run db:seed    # notification settings + sample deals/suppliers
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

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
│   ├── supplier-directory/     # Supplier master data view
│   ├── dashboard/              # Dashboard widgets, email report button
│   ├── layout/                 # App shell, sidebar (Deal Flow)
│   └── shared/                 # Buttons, inputs, pills, modals
├── lib/
│   ├── deals/                  # Deal services, validation, serialization
│   ├── customers/              # Customer master data aggregation
│   ├── supplier-masters/       # Supplier directory + pipeline rollups
│   ├── dashboard/              # Dashboard analytics queries
│   ├── email/                  # Report generation and Resend delivery
│   └── excel/                  # XLSX import/export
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
| **v1.2** | WhatsApp, full analytics page, saved views, PDF export | Planned |
| **v2** | Multi-user, roles, audit trail, attachments | Planned |

See [docs/ROADMAP.md](docs/ROADMAP.md) for detailed feature lists per phase.

## Using These Instructions with Cursor

Reference docs when extending the app:

```
@docs/ROADMAP.md
Implement v1.1 cloud Excel sync per the integrations spec.

@docs/PRODUCT_REQUIREMENTS.md @docs/DESIGN_SYSTEM.md
Add the full analytics page at /analytics.
```

## License

TBD
