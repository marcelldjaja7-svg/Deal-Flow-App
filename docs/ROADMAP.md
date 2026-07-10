# Roadmap

## Overview

This roadmap defines phased delivery for the ERP Sales & Deals Tracker. Each phase builds on the previous, delivering usable value early while progressing toward the full vision.

**Guiding principles:**
- Ship MVP quickly to replace daily Excel workflow
- Add integrations incrementally (import before cloud sync)
- Defer multi-user complexity until core features are stable
- Maintain Excel compatibility throughout

---

## Phase Summary

| Phase | Name | Focus |
|-------|------|-------|
| **MVP** | Core Tracker | Deals CRUD, line items, supplier pipeline, backlog, dashboard KPIs, upcoming deliveries, XLSX import/export |
| **v1.1** | Connected | Cloud Excel sync, scheduled email, column mapping, duplicates |
| **v1.2** | Insights | WhatsApp summary, analytics charts, PDF export, deal pipeline integration |
| **v1.3** | Tab integration | Cross-tab consistency (Deals · Backlog · Supplier · Deliveries) |
| **v2** | Team | Multi-user, roles, audit trail, document attachments |

| Phase | Status |
|-------|--------|
| **MVP** | ✅ Complete |
| **v1.1** | ✅ Complete |
| **v1.2** | ✅ Complete |
| **v1.3** | ✅ Complete |
| **v2** | Planned |

---

## MVP — Core Tracker

**Goal:** A functional web app that replaces daily Excel usage for deal tracking, with import/export to maintain Excel compatibility.

**Status:** ✅ **Complete** (shipped on branch `cursor/build-mvp-app-6cae`)

### Features

#### Deals Management
- [x] Create, read, update, delete deals
- [x] All core fields: company, PIC, contact, location, inquiry, brand, progress, customer PO number
- [x] Deal list table view with Excel-aligned columns, sorting and filtering
- [x] Deal kanban view with drag-and-drop stage changes
- [x] Deal detail slide-over panel (line items, supplier pipeline, activity)
- [x] Quick-add / edit deal modal
- [x] Bulk progress update

#### Line Items
- [x] Add/edit/delete line items per deal
- [x] Fields: brand, item name, qty, unit price, amount, total
- [x] Auto-calculate amount and total
- [x] Auto-sum deal total from line items

#### Master Data
- [x] Customer information view (`/customers`) — grouped by company with orders received rollups
- [x] Supplier information directory (`/supplier-directory`) — CRUD with orders given rollups from pipeline
- [x] Product catalog (`/products`) — SKU, pricing, category; sales rollups from line items
- [x] Excel-aligned columns across deals and master data tables

#### Supplier Pipeline
- [x] Supplier items per deal (sub-panel in deal detail)
- [x] Global supplier pipeline view (`/suppliers`)
- [x] Status flow: waiting_quote → po_issued → on_delivery → delivered
- [x] Status summary cards
- [x] Filter by status, supplier, deal

#### Backlog
- [x] Add deal to backlog with reason and priority (from deal detail)
- [x] Backlog queue view
- [x] Promote to active (remove from backlog)
- [x] Backlog count on dashboard

#### Deliveries
- [x] Upcoming deliveries view
- [x] Severity bands: overdue, due this week, due next week
- [x] Configurable alert window (7/14/30 days)
- [x] Nav badge for overdue + due-this-week count
- [x] Delivery period fields on deal form (won/order_received stages)

#### Dashboard
- [x] KPI cards: open deals, won this month, win rate, backlog count
- [x] Secondary KPIs: avg deal size, active suppliers, needs attention, in delivery
- [x] Pipeline funnel (value-based), brand breakdown, won/lost trend (6 months)
- [x] Top open deals, needs attention, supplier pipeline summary
- [x] Upcoming deliveries widget (top 5)
- [x] Backlog highlights widget (top 5)
- [x] Recent activity feed
- [x] Email report button

#### Excel Import/Export
- [x] Multi-sheet XLSX import (Deals, Line Items, Customers, Suppliers, Pipeline, Backlog, Deliveries, Products)
- [x] Multi-sheet XLSX export matching import layout
- [x] Column mapping UI with defaults
- [x] Import/export sync log

#### Email Reports
- [x] On-demand pipeline report (Dashboard + Settings)
- [x] HTML report with KPIs, funnel, customer/supplier tables
- [x] Notification settings: recipients, enable/disable, preview
- [x] Resend integration (`RESEND_API_KEY`, `EMAIL_FROM`)
- [x] Scheduled daily summary cron

#### UI Foundation
- [x] App shell: sidebar nav (Deal Flow), top bar, content area
- [x] Mobile-responsive drawer navigation (hamburger menu on small screens)
- [x] LAN access: dev server binds `0.0.0.0` for phone/tablet on same network
- [x] Master Data nav section (Customers, Suppliers, Products)
- [x] Design system tokens (light mode)
- [x] Core components: buttons, inputs, tables, cards, modals, slide-over
- [x] Status pills for progress, supplier status, delivery status
- [x] Empty states and loading states
- [x] Search by company, PIC, brand, inquiry

#### Settings
- [x] Excel import/export
- [x] Email report configuration and send
- [ ] General timezone/currency UI *(display only)*
- [ ] Pipeline stage customization *(v1.2)*

### Technical Scope (As Built)

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- **Backend:** Next.js API routes
- **Database:** SQLite (local dev); schema supports PostgreSQL
- **ORM:** Prisma 7 with better-sqlite3 adapter
- **Excel:** SheetJS (xlsx) for import/export
- **Email:** Resend API for on-demand reports
- **Auth:** None (single-user, local deployment)

### Acceptance Criteria

- [x] User can create a deal with line items and see correct totals
- [x] User can track supplier pipeline status per deal
- [x] User can move deals to backlog and promote back
- [x] User can see upcoming deliveries with overdue highlighting
- [x] User can import existing Excel file and export back
- [x] Dashboard shows accurate KPIs and analytics widgets
- [x] Customer/supplier master data shows order received and orders given rollups
- [x] App builds and runs locally with seed data

### Out of Scope (MVP — remains for later phases)

- Cloud Excel two-way sync *(v1.1)*
- Scheduled daily email / WhatsApp notifications *(v1.1 / v1.2)*
- Full analytics page at `/analytics` *(v1.2)*
- Import column mapping UI *(v1.1)*
- Dark mode *(v1.2)*
- Multi-user *(v2)*
- Document attachments *(v2)*
- Saved views *(v1.2)*
- Duplicate detection *(v1.1)*

---

## v1.1 — Connected

**Goal:** Live Excel sync and automated email summaries to reduce manual data transfer and enable proactive pipeline management.

**Status:** ✅ **Complete** (shipped on branch `cursor/implement-v1-1-6cae`)

### Features

#### Cloud Excel Sync
- [x] Microsoft Graph OAuth integration
- [x] Connect OneDrive/SharePoint workbook
- [x] Two-way sync with conflict resolution modal
- [x] Scheduled sync (every 15 minutes via cron endpoint)
- [x] Manual "Sync Now" button
- [x] Sync status and log in Settings
- [x] "Open in Excel" deep link

#### Email Daily Summary
- [x] Notification settings UI
- [x] Configure: recipients, time, timezone, depth
- [x] HTML email template with pipeline snapshot
- [x] Sections: deliveries, backlog, suppliers, follow-ups
- [x] "Send test" button
- [x] Cron job for scheduled send
- [x] Notification log

#### Enhanced Deal Features
- [x] Follow-up reminders (next_action_date, next_action_note)
- [x] Follow-up widget on dashboard
- [x] Duplicate detection on deal create
- [x] Activity timeline in deal detail
- [x] Win/loss reason codes

#### Excel Import
- [x] Column mapping UI with preview wizard
- [x] Custom mapping passed to import API

#### UI Enhancements
- [ ] Dark mode toggle
- [ ] Global search (Cmd+K)
- [ ] Improved empty states

### Technical Additions

- **Microsoft Graph:** OAuth 2.0, token refresh, workbook API
- **Email:** Resend or SendGrid integration
- **Cron:** node-cron or Vercel Cron
- **Encryption:** Token storage at rest

### Acceptance Criteria

- [x] User can connect Excel workbook and sync bidirectionally
- [x] Conflicts show resolution modal
- [x] Daily email arrives at configured time (via cron)
- [x] Duplicate warning appears on similar deal create

### Out of Scope (v1.1)

- WhatsApp notifications
- PDF export
- Saved views
- Pipeline velocity
- Supplier scorecard
- Multi-user

---

## v1.2 — Insights

**Goal:** WhatsApp notifications and advanced analytics for deeper pipeline insights.

**Status:** ✅ **Complete** (shipped on branch `cursor/implement-v1-2-6cae`)

### Features

#### WhatsApp Daily Summary
- [x] Twilio REST API integration
- [x] WhatsApp number configuration in Settings
- [x] Plain-text summary message
- [x] Enable/disable toggle
- [x] "Send test" and preview buttons

#### Advanced Analytics
- [x] Full analytics page at `/analytics`
- [x] Pipeline velocity: avg days per stage
- [x] Bottleneck identification
- [x] Supplier performance scorecard
- [x] On-time delivery percentage
- [x] Average quote turnaround
- [x] Backlog aging chart
- [x] Win/loss reason breakdown

#### Saved Views
- [x] Save current filters/sort as named view
- [x] Load saved views from deals page
- [x] Default views: "Hot deals", "Stuck at quote" (seeded)

#### Deal Pipeline Integration (v1.3)
- [x] Simplified progress to 6 stages; removed redundant deal status field
- [x] Line items sync to Products catalog (SKU, name, brand, category, currency)
- [x] Product picker on deal line items; bidirectional catalog sync
- [x] Supplier allocation on deals with directory picker + optional line-item link
- [x] Customer picker on deal form; Customers page links to deals
- [x] Backlog ↔ deals sync (activity logging, Excel import fix, table badge)
- [x] Delete saved views

#### Deal Workflow Simplification (v1.4)

**Status:** ✅ **Complete** (branch `cursor/deal-workflow-simplify-6cae`, PR #11)

- [x] Progress reduced to 4 stages: Inquiry, Quote, PO Received, No Response
- [x] Customer `deliveryStatus` + `expectedDeliveryDate` + auto ETA on deals
- [x] Inquiry Date / PO Date; removed next-action note
- [x] Deal suppliers: category-only (removed linked line item + supplier status)
- [x] Supplier Pipeline rewrite with GPM columns from Products unit cost
- [x] Deliveries tab linked to deal fields (PIC, location, items, ETA)
- [x] **Removed Backlog** tab, model, APIs, and nav
- [x] Schema migration `20260710100000_deal_workflow_simplify`
- [x] Updated `verify:integration` for progress + ETA checks

#### Tab Integration — Deals · Backlog · Supplier (v1.3.1) — superseded

> v1.3.1 backlog/procurement integration was replaced by v1.4 workflow simplification. Historical notes retained in git history; see [TAB_INTEGRATION.md](TAB_INTEGRATION.md) for current rules.


#### Export Enhancements
- [x] PDF analytics snapshot export
- [x] HTML analytics export

#### UX Polish
- [x] Keyboard shortcuts (N, E, Esc, ?)
- [x] Shortcut help modal
- [x] Supplier items stuck > N days highlighting (pipeline + analytics)

### Technical Additions

- **WhatsApp:** Twilio SDK or Meta Cloud API
- **PDF:** react-pdf or puppeteer for analytics export
- **Saved views:** JSON storage in database

### Acceptance Criteria

- [ ] WhatsApp summary delivers when enabled
- [ ] Pipeline velocity shows accurate avg days per stage
- [ ] Supplier scorecard calculates on-time %
- [ ] User can save and load filter views
- [ ] PDF export matches analytics page

### Out of Scope (v1.2)

- Multi-user
- Roles and permissions
- Document attachments
- Full audit log

---

## v2 — Team

**Goal:** Enable team collaboration with user accounts, roles, and full audit trail.

### Features

#### Multi-User Authentication
- [ ] User registration and login
- [ ] Password reset flow
- [ ] Session management
- [ ] Optional: SSO (Google, Microsoft)

#### Roles and Permissions

| Role | Permissions |
|------|-------------|
| Admin | Full access, user management, settings |
| Editor | Create, edit, delete deals; view all |
| Viewer | Read-only access to all data |

- [ ] Role assignment per user
- [ ] Permission checks on all mutations
- [ ] UI hides actions based on role

#### Audit Trail
- [ ] Log all mutations with actor (user ID)
- [ ] Global audit log view in Settings
- [ ] Filter by user, entity, date range
- [ ] Export audit log

#### Document Attachments
- [ ] Upload PO, quotes, contracts per deal
- [ ] File storage (S3, Cloudflare R2, or local)
- [ ] Preview PDF/images in app
- [ ] Download attachments

#### Team Features
- [ ] Assignee field on deals and backlog items
- [ ] "My deals" filter
- [ ] Activity feed (team-wide recent changes)
- [ ] @mentions in notes (optional)

#### Enhanced Notifications
- [ ] Per-user notification preferences
- [ ] Notify on deal assignment
- [ ] Notify on mention

### Technical Additions

- **Auth:** NextAuth.js, Clerk, or custom JWT
- **Storage:** S3-compatible for attachments
- **Audit:** Append-only audit log table

### Acceptance Criteria

- [ ] Multiple users can log in with different roles
- [ ] Viewer cannot edit deals
- [ ] All changes logged with user attribution
- [ ] User can attach and view documents on deals
- [ ] Assignee filter shows correct deals

---

## Future Considerations (Post-v2)

These features are not scheduled but documented for potential future phases:

| Feature | Description |
|---------|-------------|
| Mobile app | Native iOS/Android or PWA |
| API access | Public REST/GraphQL API for integrations |
| Custom fields | User-defined fields on deals |
| Workflow automation | Triggers and actions (e.g., auto-move to backlog after N days) |
| Reporting builder | Custom report templates |
| Integrations | CRM (Salesforce, HubSpot), accounting (QuickBooks) |
| AI insights | Deal scoring, churn prediction, quote suggestions |
| Multi-currency | Full currency conversion support |
| Localization | Multi-language UI |

---

## Dependencies

```mermaid
flowchart LR
    MVP --> v1_1
    v1_1 --> v1_2
    v1_2 --> v2
    
    subgraph MVP
        Deals
        LineItems
        Suppliers
        Backlog
        Deliveries
        XLSX
    end
    
    subgraph v1_1
        CloudSync
        Email
        Analytics
    end
    
    subgraph v1_2
        WhatsApp
        Velocity
        SavedViews
    end
    
    subgraph v2
        MultiUser
        Roles
        Audit
        Attachments
    end
```

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Excel sync complexity | Start with import/export; cloud sync in v1.1 with conflict UI |
| WhatsApp template approval delays | Use Twilio sandbox for testing; document Meta approval process |
| Scope creep | Strict phase boundaries; defer nice-to-haves to next phase |
| Performance with large datasets | Index key columns; paginate tables; lazy load charts |
| Single-user assumption limits adoption | Design data model with user_id nullable; add in v2 |

---

## Success Metrics

| Phase | Metric | Target |
|-------|--------|--------|
| MVP | Daily active use | User tracks all deals in app |
| MVP | Excel import success | 95% of rows import without error |
| v1.1 | Sync reliability | 99% sync success rate |
| v1.1 | Email delivery | 99% delivery within 5 min of schedule |
| v1.2 | WhatsApp delivery | 95% delivery (accounting for opt-outs) |
| v2 | Team adoption | 3+ active users within 30 days |

---

## Getting Started

To begin implementation:

1. Review [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) for feature details and acceptance criteria
2. Review [TAB_INTEGRATION.md](TAB_INTEGRATION.md) when changing Deals, Backlog, Supplier, or Deliveries
3. Review [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for UI specifications
4. Review [DATA_MODEL.md](DATA_MODEL.md) for schema and migrations
5. Review [INTEGRATIONS.md](INTEGRATIONS.md) for Excel, email, WhatsApp, and cron specs
6. Pick features from the phase tables above; use Cursor with these docs as context

### Implementation note

When building, prefer a **component library** (e.g. shadcn/ui + TanStack Table + Recharts) to hit the professional UI bar quickly while following [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
