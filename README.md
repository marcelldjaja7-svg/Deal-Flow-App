# Sales & Deal Tracker

A professional web application for tracking sales pipelines, managing deals, monitoring supplier procurement, and analyzing deal flow — with seamless Excel integration.

## Overview

The Sales & Deal Tracker elevates Excel-based sales tracking into a structured, analytics-ready system. It maintains compatibility with your existing Excel workflow while providing:

- **Deal flow tracking** — Kanban and table views with progress stages, line items, and win/loss management
- **Supplier pipeline** — Track procurement status from quote request to delivery
- **Backlog management** — Queue blocked or deprioritized deals separately from active pipeline
- **Delivery monitoring** — Alerts for upcoming and overdue deliveries
- **Analytics dashboard** — Pipeline funnel, win rates, revenue by brand, supplier performance
- **Excel integration** — Import/export and cloud two-way sync with OneDrive/SharePoint
- **Daily notifications** — Automated email and WhatsApp pipeline summaries

The UI blends enterprise information density (SAP Fiori) with consumer-grade clarity (Apple) for a clean, professional experience.

## Documentation

| Document | Description |
|----------|-------------|
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md) | Features, workflows, acceptance criteria, and glossary |
| [Design System](docs/DESIGN_SYSTEM.md) | SAP × Apple visual language, components, and screen layouts |
| [Data Model](docs/DATA_MODEL.md) | Database schema, Excel column mapping, and validation rules |
| [Integrations](docs/INTEGRATIONS.md) | Excel sync, email, WhatsApp, and scheduled jobs |
| [Roadmap](docs/ROADMAP.md) | Phased delivery plan: MVP → v1.1 → v1.2 → v2 |

## Suggested Tech Stack

These are recommendations, not requirements. Adjust based on your preferences and deployment target.

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14+ (App Router), React, TypeScript |
| Styling | Tailwind CSS, shadcn/ui components |
| Tables | TanStack Table |
| Charts | Recharts |
| Backend | Next.js API routes or Node/Express |
| Database | PostgreSQL (production), SQLite (local dev) |
| ORM | Prisma or Drizzle |
| Excel | SheetJS (xlsx), Microsoft Graph API (cloud sync) |
| Email | Resend or SendGrid |
| WhatsApp | Twilio or Meta Cloud API |
| Deployment | Vercel, Railway, or self-hosted |

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL (or SQLite for local development)
- npm or pnpm

### Development Setup

```bash
# Clone the repository
git clone https://github.com/marcelldjaja7-svg/Cursor---Sales-and-Deal-Tracker.git
cd Cursor---Sales-and-Deal-Tracker

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Apply database migrations (SQLite by default)
npm run db:migrate

# Seed default settings (optional sample deal: SEED_SAMPLE_DATA=true npm run db:seed)
npm run db:seed

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the app and [http://localhost:3000/api/health](http://localhost:3000/api/health) for the database health check.

### Database Commands

| Command | Description |
|---------|-------------|
| `npm run db:migrate` | Create and apply migrations |
| `npm run db:push` | Push schema changes without migration (dev) |
| `npm run db:seed` | Seed notification settings and optional sample data |
| `npm run db:studio` | Open Prisma Studio to browse data |
| `npm run db:reset` | Reset database and re-run migrations + seed |

Local development uses **SQLite** (`file:./prisma/dev.db`). For production, set `DATABASE_URL` to a PostgreSQL connection string in `.env`.

### Environment Variables

See [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) for full list. Key variables:

```env
DATABASE_URL="file:./prisma/dev.db"
APP_URL=http://localhost:3000
```

# Email (v1.1+)
RESEND_API_KEY=re_xxxx
EMAIL_FROM=summary@yourapp.com

# WhatsApp (v1.2+)
TWILIO_ACCOUNT_SID=ACxxxx
TWILIO_AUTH_TOKEN=xxxx

# Excel cloud sync (v1.1+)
MICROSOFT_CLIENT_ID=xxxx
MICROSOFT_CLIENT_SECRET=xxxx
```

## Using These Instructions with Cursor

This repository is designed for AI-assisted development with Cursor. The documentation provides comprehensive specifications that Cursor can reference when implementing features.

### Recommended Workflow

1. **Start a new Cursor chat** and reference the relevant docs:
   ```
   @docs/PRODUCT_REQUIREMENTS.md @docs/DESIGN_SYSTEM.md
   Implement the deals table view per the PRD and design system.
   ```

2. **Work phase by phase** following [docs/ROADMAP.md](docs/ROADMAP.md):
   - MVP first: deals, line items, supplier pipeline, backlog, deliveries, XLSX import/export
   - Then v1.1: cloud Excel sync, email notifications, analytics
   - Then v1.2: WhatsApp, advanced analytics, saved views

3. **Reference specific sections** when implementing:
   - UI components → `@docs/DESIGN_SYSTEM.md`
   - Database schema → `@docs/DATA_MODEL.md`
   - API integrations → `@docs/INTEGRATIONS.md`
   - Feature acceptance criteria → `@docs/PRODUCT_REQUIREMENTS.md`

4. **Use acceptance criteria as checklists** — each feature in the PRD has testable acceptance criteria.

### Example Prompts

```
@docs/ROADMAP.md @docs/DATA_MODEL.md
Set up the Next.js project with Prisma and create the database schema for MVP.

@docs/PRODUCT_REQUIREMENTS.md @docs/DESIGN_SYSTEM.md
Implement the deal detail slide-over panel with line items and supplier pipeline sections.

@docs/INTEGRATIONS.md
Implement XLSX import with column mapping UI per the integrations spec.
```

## Project Structure

```
├── app/                    # Next.js App Router
│   ├── api/health/         # Database health check
│   ├── layout.tsx
│   └── page.tsx            # MVP status dashboard
├── lib/
│   ├── prisma.ts           # Prisma client (SQLite adapter)
│   └── deal-calculations.ts
├── prisma/
│   ├── schema.prisma       # MVP database schema
│   ├── migrations/         # Applied migrations
│   └── seed.ts
├── prisma.config.ts        # Prisma 7 config
└── docs/                   # Product & design documentation
```

## Roadmap Summary

| Phase | Focus | Status |
|-------|-------|--------|
| **MVP** | Core tracker with XLSX import/export | In progress (schema ready) |
| **v1.1** | Cloud Excel sync, email notifications | Planned |
| **v1.2** | WhatsApp, advanced analytics | Planned |
| **v2** | Multi-user, roles, audit trail | Planned |

See [docs/ROADMAP.md](docs/ROADMAP.md) for detailed feature lists and acceptance criteria per phase.

## License

TBD
