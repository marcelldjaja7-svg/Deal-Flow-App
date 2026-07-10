# Product Requirements — Deal Flow (ERP Sales & Deals Tracker)

## 1. Overview

### 1.1 Purpose

The ERP Sales & Deals Tracker is a professional web application that elevates Excel-based sales and deal tracking. It maintains a live link to an existing Excel workbook while providing structured deal management, supplier pipeline tracking, analytics, backlog management, delivery monitoring, and automated daily summaries.

The app is designed for sales professionals and deal managers who currently track opportunities in spreadsheets and need a more capable tool for analysis, workflow management, and proactive alerts — without abandoning their existing Excel workflow.

### 1.2 Goals

- Replace manual Excel-only tracking with a structured, searchable, analytics-ready system
- Preserve Excel compatibility via import/export and cloud two-way sync
- Provide visibility into deal progress, supplier status, and delivery deadlines
- Surface actionable insights through dashboards and automated notifications
- Deliver a clean, professional UI blending enterprise density (SAP Fiori) with consumer polish (Apple)

### 1.3 Non-Goals (v1)

- Full ERP replacement (inventory, accounting, HR)
- Multi-tenant SaaS billing
- Native mobile apps (responsive web is sufficient for v1)
- Real-time collaborative editing (Google Docs-style)

### 1.4 Assumptions

- **Primary user:** Single user initially; architecture should allow team expansion in v2
- **Excel integration:** Cloud two-way sync (OneDrive/SharePoint via Microsoft Graph) as primary; XLSX import/export as fallback
- **Notifications:** Email (transactional provider) and WhatsApp (Twilio or Meta Cloud API)
- **Currency:** Single default currency with optional currency code field for future multi-currency support

---

## 2. Core Entities

### 2.1 Deal

The primary record representing a sales opportunity or active order.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | UUID | auto | Unique identifier |
| `company_name` | string | yes | Customer / prospect company |
| `pic` | string | yes | Person in charge (contact name) |
| `contact_tel` | string | no | Contact telephone |
| `contact_email` | email | no | Contact email |
| `location` | string | no | Geographic location or site |
| `inquiry` | text | no | Inquiry description or RFQ summary |
| `brand` | string | no | Primary brand associated with deal |
| `progress` | enum | yes | Current pipeline stage (see §2.1.1) — sole workflow field |
| `won_date` | date | conditional | Set when progress reaches `order_received` or later |
| `lost_reason` | enum | conditional | Required when progress = `lost` (see §7.5) |
| `delivery_start` | date | conditional | Required when progress ≥ `order_received` |
| `delivery_end` | date | conditional | Required when progress ≥ `order_received` |
| `delivery_notes` | text | no | SLA notes, special delivery instructions |
| `deal_total` | decimal | computed | Sum of line item totals |
| `currency` | string | no | ISO 4217 code (default: user setting) |
| `next_action_date` | date | no | Follow-up reminder date |
| `next_action_note` | text | no | What to do next |
| `tags` | string[] | no | Freeform labels for filtering |
| `notes` | text | no | Internal notes |
| `is_backlogged` | boolean | no | Whether deal is in backlog queue |
| `created_at` | datetime | auto | Record creation timestamp |
| `updated_at` | datetime | auto | Last modification timestamp |

#### 2.1.1 Deal Progress Stages

Default pipeline stages (configurable in Settings):

| Stage | Label | Description |
|-------|-------|-------------|
| `inquiry` | Inquiry | Initial customer inquiry received |
| `quote` | Quote | Quotation prepared or sent |
| `order_received` | Order Received | Customer PO or order confirmed |
| `on_delivery` | On Delivery | Fulfilling order to customer |
| `delivered` | Delivered | Delivered and closed |
| `lost` | Lost | Deal lost / closed unfavorably |

Default flow:

```
inquiry → quote → order_received → on_delivery → delivered
                                    ↘ lost (from any active stage)
```

When a deal reaches `order_received`:

1. Prompt for delivery period (`delivery_start`, `delivery_end`)
2. Record `won_date` (default: today)
3. Deal remains in active pipeline until `delivered` or `lost`

**Removed:** separate `status` field (`open`/`won`/`lost`) — use progress only.

#### 2.1.2 Order Received Flow

When a deal transitions to `order_received`:

1. Prompt user for delivery period (`delivery_start`, `delivery_end`)
2. Require `delivery_start` and `delivery_end` dates
3. Optionally capture `delivery_notes`
4. Record `won_date` (default: today)
5. Deal appears in Upcoming Deliveries view based on `delivery_end`

### 2.2 Deal Line Item

Individual products or services within a deal.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | UUID | auto | Unique identifier |
| `deal_id` | UUID | yes | Parent deal reference |
| `product_id` | UUID | no | FK to ProductMaster — auto-linked on save |
| `brand` | string | yes | Brand name |
| `item_name` | string | yes | Product or service name |
| `qty` | decimal | yes | Quantity (≥ 0) |
| `unit_price` | decimal | yes | Price per unit (≥ 0) |
| `amount` | decimal | computed | `qty × unit_price` |
| `tax_percent` | decimal | no | Tax percentage (0–100) |
| `total_amount` | decimal | computed | `amount × (1 + tax_percent/100)` |
| `currency` | string | no | Inherits from deal if blank |
| `sort_order` | integer | no | Display order within deal |
| `notes` | text | no | Line-level notes |

**Computed fields:**
- `amount = qty × unit_price`
- `total_amount = amount × (1 + tax_percent / 100)` (or `amount` if no tax)
- Deal `deal_total = SUM(line_items.total_amount)`

### 2.3 Supplier Pipeline Item

Tracks procurement status for items sourced from suppliers, linked to a deal or standalone.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | UUID | auto | Unique identifier |
| `deal_id` | UUID | no | Optional parent deal |
| `supplier_master_id` | UUID | no | FK to SupplierMaster — auto-linked on save |
| `line_item_id` | UUID | no | Optional link to a deal line item |
| `supplier_name` | string | yes | Supplier company name (denormalized) |
| `item_description` | string | yes | Item being procured |
| `status` | enum | yes | Pipeline status (see §2.3.1) |
| `po_number` | string | no | Purchase order reference |
| `quote_received_date` | date | no | When supplier quote was received |
| `po_issued_date` | date | no | When PO was issued to supplier |
| `expected_delivery_date` | date | no | Expected arrival date |
| `actual_delivery_date` | date | no | Actual delivery date |
| `qty` | decimal | no | Quantity ordered |
| `amount` | decimal | no | Cost from supplier |
| `currency` | string | no | Currency code |
| `notes` | text | no | Additional notes |
| `created_at` | datetime | auto | Record creation |
| `updated_at` | datetime | auto | Last modification |

#### 2.3.1 Supplier Pipeline Statuses

| Status | Label | Description |
|--------|-------|-------------|
| `waiting_quote` | Waiting for Quote | Awaiting supplier quotation |
| `po_issued` | PO Issued | Purchase order sent to supplier |
| `on_delivery` | On Delivery | Item shipped / in transit |
| `delivered` | Delivered | Item received from supplier |

**Status flow:**

```mermaid
stateDiagram-v2
    direction LR
    WaitingQuote --> POIssued: quote received
    POIssued --> OnDelivery: shipped
    OnDelivery --> Delivered: received
```

Enum values: `waiting_quote` | `po_issued` | `on_delivery` | `delivered`

**Auto-date capture:** When status changes, prompt to set relevant date (`quote_received_date`, `po_issued_date`, `expected_delivery_date`, `actual_delivery_date`).

### 2.4 Backlog Item

Represents a deal that is blocked, deprioritized, or waiting on external factors.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | UUID | auto | Unique identifier |
| `deal_id` | UUID | yes | Referenced deal |
| `reason` | enum | yes | Blocker type (see §2.4.1) |
| `priority` | enum | yes | `low`, `medium`, `high`, `critical` |
| `notes` | text | no | Explanation of blockage |
| `follow_up_date` | date | no | When to revisit |
| `owner` | string | no | Responsible person (for future team mode) |
| `created_at` | datetime | auto | When added to backlog |
| `resolved_at` | datetime | no | When promoted or closed |

#### 2.4.1 Backlog Reason Codes

| Reason | Label |
|--------|-------|
| `waiting_quote` | Waiting for Supplier Quote |
| `internal_approval` | Internal Approval Pending |
| `supplier_delay` | Supplier Delay |
| `customer_hold` | Customer On Hold |
| `budget_pending` | Budget Not Approved |
| `other` | Other |

---

## 3. Feature Requirements

### 3.1 Deal Flow Tracking

#### 3.1.1 Deal List (Table View)

- Display all deals in a sortable, filterable data table
- Default columns: Company Name, PIC, Brand, Progress, Status, Deal Total, Delivery End, Next Action
- Column visibility toggle (user preference)
- Row click opens deal detail slide-over panel
- Inline progress dropdown for quick status updates
- Bulk actions: change progress, add tag, move to backlog, export selected

**Acceptance criteria:**
- [ ] Table loads within 2s for up to 1,000 deals
- [ ] Sorting works on all visible columns
- [ ] Filters persist in URL query params
- [ ] Bulk update applies to all selected rows with confirmation

#### 3.1.2 Deal Kanban View

- Columns represent progress stages
- Cards show: company name, brand, deal total, delivery end (if set), days in stage
- Drag-and-drop to change progress stage
- Card click opens detail panel
- Column totals: count and sum of deal values

**Acceptance criteria:**
- [ ] Drag-and-drop updates progress with optimistic UI
- [ ] Won/order_received transition triggers delivery period modal
- [ ] Kanban and table views share same filtered dataset

#### 3.1.3 Deal Detail Panel

Slide-over panel (right side) containing:

1. **Header:** Company name, progress badge, status, deal total
2. **Contact section:** PIC, tel, email, location
3. **Inquiry section:** Inquiry text, brand, tags, notes
4. **Line items table:** Brand, item, qty, unit price, amount, total — with add/edit/delete
5. **Supplier pipeline sub-panel:** Linked supplier items with status chips
6. **Delivery period section:** Start/end dates, notes (visible when order_received+)
7. **Won/Lost section:** Won date, lost reason (when applicable)
8. **Activity timeline:** Status changes, field edits, notes added
9. **Actions:** Edit, move to backlog, mark won/lost, delete (with confirm)

**Acceptance criteria:**
- [ ] All deal fields editable inline or via edit mode
- [ ] Line item totals recalculate on change
- [ ] Activity log captures all mutations with timestamp

#### 3.1.4 Quick Add Deal

- Accessible from dashboard and deals page (+ button)
- Modal form with required fields: company name, PIC, progress
- Optional: all other deal fields
- On save: redirect to deal detail or close modal with toast

### 3.2 Supplier Pipeline

#### 3.2.1 Per-Deal Supplier Panel

- Embedded in deal detail (§3.1.3)
- Add supplier row: supplier name, item, initial status
- Status chip with dropdown to advance status
- Date fields appear contextually per status

#### 3.2.2 Global Supplier Pipeline View

- Dedicated nav item: **Suppliers**
- Table of all supplier pipeline items across deals
- Columns: Supplier, Item, Status, Deal (link), PO#, Expected Delivery, Days in Status
- Filters: status, supplier name, deal, overdue expected delivery
- Summary cards: count per status, items stuck > N days (configurable, default 7)

**Acceptance criteria:**
- [ ] Filter by each status returns correct subset
- [ ] "Stuck" items highlighted when in same status > threshold days
- [ ] Clicking deal link opens deal detail panel

### 3.3 Analytics Dashboard

#### 3.3.1 Dashboard (Home)

Primary landing page with at-a-glance metrics:

**KPI cards (top row):**
- Open deals (count + total value)
- Won this month (count + value)
- Win rate (rolling 90 days)
- Backlog count

**Charts (middle section):**
- Pipeline funnel: deal count and value by progress stage
- Won vs lost trend (monthly bar chart, last 6 months)
- Revenue by brand (horizontal bar, top 10)

**Widgets (bottom section):**
- Upcoming deliveries (next 7 days) — see §3.4
- Backlog highlights (top 5 by priority)
- Supplier items needing attention (stuck > 7 days)

**Filters:** Date range picker (applies to charts and KPIs)

**Acceptance criteria:**
- [ ] Dashboard loads within 3s
- [ ] All charts reflect current data
- [ ] Date filter updates all dashboard components

#### 3.3.2 Full Analytics Page

Dedicated nav item: **Analytics**

- Pipeline value by stage (funnel + table)
- Win/loss analysis with reason breakdown
- Revenue by brand, location, and time period
- Supplier lead-time averages (quote turnaround, delivery time)
- Pipeline velocity: average days per stage, bottleneck identification
- Supplier performance scorecard: on-time delivery %, avg quote days
- Backlog aging chart (items by days in backlog)
- Export: PDF snapshot or Excel download of current analytics view

**Acceptance criteria:**
- [ ] All charts support period filter (7d, 30d, 90d, YTD, custom)
- [ ] Export produces readable PDF/Excel matching on-screen data

### 3.4 Delivery Alerts & Upcoming Deliveries

#### 3.4.1 Upcoming Deliveries View

Dedicated nav item: **Deliveries**

Shows deals where `delivery_end` is approaching or past due.

**Severity bands:**

| Band | Condition | Visual |
|------|-----------|--------|
| Overdue | `delivery_end < today` | Red indicator |
| Due this week | `delivery_end` within 7 days | Amber indicator |
| Due next week | `delivery_end` within 8–14 days | Neutral/blue indicator |

**Table columns:** Company, Brand, Delivery Start, Delivery End, Days Remaining, Progress, Deal Total, PIC

**Configuration (Settings):**
- Alert window: 7 / 14 / 30 days (default: 14)
- Include completed deals: yes/no (default: no)

**Nav badge:** Count of overdue + due-this-week deals on Deliveries nav item.

**Acceptance criteria:**
- [ ] Overdue deals always appear at top, sorted by days overdue desc
- [ ] Badge count matches overdue + due-this-week count
- [ ] Changing delivery dates immediately updates this view

### 3.5 Backlog

#### 3.5.1 Backlog Queue

Dedicated nav item: **Backlog**

- Table: Deal (link), Company, Reason, Priority, Follow-up Date, Days in Backlog, Notes
- Sort by priority (critical first), then follow-up date
- Filter by reason, priority
- Actions per row:
  - **Promote to active:** Sets `is_backlogged = false`, deal returns to main pipeline
  - **Edit:** Update reason, priority, notes, follow-up date
  - **Remove:** Delete backlog entry (deal remains, just removed from backlog)

**Add to backlog:** From deal detail or deals list bulk action. Requires reason and priority.

**Dashboard widget:** Backlog count KPI + top 5 items teaser with "View all" link.

**Acceptance criteria:**
- [ ] Promoted deals appear in main deals list immediately
- [ ] Backlog deals excluded from pipeline funnel by default
- [ ] Follow-up date overdue items highlighted

### 3.6 Excel Link & Editing

#### 3.6.1 Sync Modes

| Mode | Description | Priority |
|------|-------------|----------|
| Cloud sync | Connect OneDrive/SharePoint workbook URL; OAuth auth; periodic + on-demand sync | Primary (v1.1) |
| Import | Upload XLSX/CSV file; one-time or repeat import | MVP |
| Export | Download current data as XLSX matching Excel layout | MVP |

#### 3.6.2 Column Mapping

Settings UI to map Excel column headers to app fields.

**Default mapping (matches existing Excel):**

| Excel Column | App Field |
|--------------|-----------|
| Company Name | `deal.company_name` |
| PIC | `deal.pic` |
| Contact Tel | `deal.contact_tel` |
| Contact Email | `deal.contact_email` |
| Location | `deal.location` |
| Inquiry | `deal.inquiry` |
| Brand | `deal.brand` |
| Progress | `deal.progress` |

User can add mappings for line item columns if present in Excel (Brand, Item, Qty, Amount).

#### 3.6.3 Two-Way Sync Rules

- App is source of truth for structured relational data (line items, supplier pipeline, backlog)
- Excel sync covers flat deal-level columns
- Sync direction: bidirectional for mapped deal fields
- Conflict resolution: **review conflicts modal** — show side-by-side diff, user picks app or Excel value per field
- Sync log: timestamp, direction, rows affected, conflicts resolved

#### 3.6.4 In-App Grid Editor

- Spreadsheet-like grid view of deals (optional view mode on Deals page)
- Inline cell editing for mapped fields
- Add row, delete row (with confirmation)
- Changes sync to database immediately; Excel sync on next sync cycle or manual trigger
- "Open in Excel" link when workbook is cloud-hosted

**Acceptance criteria:**
- [ ] Import of standard XLSX with default columns creates deals correctly
- [ ] Export produces XLSX matching original column layout
- [ ] Cloud sync completes within 30s for up to 1,000 rows
- [ ] Conflict modal appears when same field changed in both app and Excel since last sync

### 3.7 Daily Summary Notifications

#### 3.7.1 Schedule

- Cron job runs daily at user-configured time (default: 08:00 local timezone)
- User configures in Settings → Notifications

#### 3.7.2 Email Summary

HTML email containing:

1. **Pipeline snapshot:** Count and total value per progress stage
2. **Upcoming deliveries:** Deals due within alert window (overdue highlighted)
3. **Backlog highlights:** Items with follow-up date today or overdue
4. **Supplier attention:** Items stuck in same status > N days
5. **Follow-up reminders:** Deals with `next_action_date` = today
6. **Footer:** Link to open app

#### 3.7.3 WhatsApp Summary

Plain-text message (character-limited, ~1,600 chars):

```
📊 Daily Pipeline Summary — [Date]

Pipeline: [X] open deals ($[total])
Won this month: [X] ($[total])

⚠️ Deliveries:
- [Company] due [date] (overdue/due soon)
...

📋 Backlog: [X] items ([Y] need follow-up)

🏭 Suppliers: [X] items need attention

→ Open app: [URL]
```

#### 3.7.4 Notification Settings

| Setting | Options | Default |
|---------|---------|---------|
| Email enabled | on/off | on |
| Email recipients | comma-separated | user email |
| WhatsApp enabled | on/off | off |
| WhatsApp number | E.164 format | — |
| Summary time | HH:MM | 08:00 |
| Timezone | IANA timezone | user locale |
| Summary depth | brief / standard / detailed | standard |
| Supplier stuck threshold | days | 7 |

**Acceptance criteria:**
- [ ] Email delivers within 5 minutes of scheduled time
- [ ] WhatsApp delivers when enabled and number verified
- [ ] Disabling a channel prevents sends on that channel
- [ ] "Send test notification" button works in Settings

---

## 4. Professional Feature Enhancements

These features elevate the app beyond basic Excel replacement.

### 4.1 Global Search

- Search bar in top nav
- Searches across: company name, PIC, brand, inquiry text, PO numbers, supplier names, tags
- Results grouped by type (Deals, Suppliers, Backlog)
- Keyboard shortcut: `Cmd/Ctrl + K`

### 4.2 Follow-Up Reminders

- `next_action_date` and `next_action_note` on deals
- Appears in dashboard widget and daily summary
- Optional: in-app notification badge on due date

### 4.3 Duplicate Detection

- On deal create: fuzzy match on `company_name` + `inquiry`
- Warning modal: "Similar deal exists: [Company] — [Inquiry snippet]" with link to existing deal
- User can proceed or cancel

### 4.4 Currency & Tax Fields

- `currency` field on deals and line items (ISO 4217 code; default from user settings)
- `unit_price`, `tax_percent`, `amount`, and `total_amount` on line items
- `deal_total` computed as sum of line item totals
- Display currency symbol in tables and KPI cards per deal currency
- Future v2: multi-currency conversion and reporting

### 4.5 Win/Loss Reason Codes

| Code | Label |
|------|-------|
| `price` | Lost on Price |
| `competitor` | Lost to Competitor |
| `timing` | Bad Timing |
| `no_budget` | No Budget |
| `no_response` | No Response |
| `scope_change` | Scope Changed |
| `other` | Other |

Required when `status = lost`. Used in analytics win/loss breakdown.

### 4.6 Pipeline Velocity

- Track `entered_stage_at` per progress transition
- Analytics: average days in each stage
- Bottleneck report: stage with highest average dwell time
- Deal card shows "X days in [stage]"

### 4.7 Supplier Performance Scorecard

- Per supplier: on-time delivery %, average quote turnaround days, total POs
- Accessible from Analytics page and supplier name click in pipeline

### 4.8 Audit Log

- Every mutation logged: entity, field, old value, new value, timestamp, actor (user ID when multi-user)
- Viewable in deal activity timeline
- Global audit log in Settings (v2)

### 4.9 Saved Views & Filters

- Save current filter/sort/column config as named view
- Examples: "Hot deals", "Stuck at quoting", "High value open"
- Access from deals page dropdown

### 4.10 Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + K` | Global search |
| `N` | New deal (on deals page) |
| `E` | Edit selected deal |
| `Esc` | Close panel/modal |
| `?` | Show shortcut help |

### 4.11 Dark Mode

- Toggle in Settings or system preference detection
- Full theme support per Design System tokens

### 4.12 Data Export

- Full pipeline export to XLSX matching Excel layout
- Include line items as additional sheet
- Include supplier pipeline as additional sheet
- Scheduled weekly export option (v1.2)

---

## 5. Information Architecture

### 5.1 Primary Navigation

| Nav Item | Route | Description |
|----------|-------|-------------|
| Dashboard | `/` | KPIs, charts, widgets, email report |
| Deals | `/deals` | Excel-aligned table and kanban views |
| **Master Data → Customers** | `/customers` | Customer directory with orders received rollups |
| **Master Data → Suppliers** | `/supplier-directory` | Supplier contacts with orders given rollups |
| **Master Data → Products** | `/products` | Product catalog with qty sold, revenue, and deal rollups |
| Supplier Pipeline | `/suppliers` | Global procurement pipeline items |
| Backlog | `/backlog` | Blocked/deprioritized deals |
| Deliveries | `/deliveries` | Upcoming and overdue deliveries |
| Analytics | `/analytics` | Full analytics page *(v1.2 — not in MVP)* |
| Settings | `/settings` | Multi-sheet Excel import/export, email reports, LAN/mobile guide |

### 5.2 Information Architecture Diagram

```mermaid
flowchart TB
    subgraph nav [Primary Navigation]
        Dashboard
        Deals
        Suppliers
        Backlog
        Deliveries
        Analytics
        Settings
    end
    Deals --> DealDetail
    DealDetail --> LineItems
    DealDetail --> SupplierPipeline
    DealDetail --> DeliveryPeriod
    Settings --> ExcelSync
    Settings --> Notifications
```

### 5.3 Settings Sub-Sections

- **General:** Timezone, currency, date format
- **Excel Sync:** Connection, column mapping, sync now, sync log
- **Notifications:** Email/WhatsApp config, test send
- **Pipeline:** Customize progress stage labels and order
- **Appearance:** Theme (light/dark/system)
- **Data:** Export all, import, audit log (v2)

---

## 6. User Workflows

### 6.1 New Inquiry to Won Deal

1. Customer sends inquiry
2. User clicks **+ New Deal**, enters company, PIC, inquiry, brand
3. Deal created at `inquiry` stage
4. User adds line items (brand, item, qty, unit price)
5. User advances to `quoting`, adds supplier pipeline items
6. Supplier quotes received → status updated
7. User sends quote, advances to `negotiation`
8. Customer confirms → user advances to `order_received`
9. App prompts: confirm won, enter delivery period
10. Deal appears in Deliveries view
11. User fulfills order, advances to `in_delivery` → `completed`

### 6.2 Deal Blocked → Backlog → Resume

1. Deal stuck waiting for supplier quote
2. User moves deal to backlog (reason: `waiting_quote`, priority: `medium`)
3. Deal removed from active pipeline funnel
4. Supplier quote arrives; user promotes deal from backlog
5. Deal returns to active pipeline at previous progress stage

### 6.3 Daily Review via Notification

1. User receives email/WhatsApp at 08:00
2. Summary shows 2 overdue deliveries, 3 backlog follow-ups due
3. User clicks app link, reviews Deliveries and Backlog
4. Takes action on overdue items

---

## 7. Acceptance Criteria Summary

### MVP (Phase 1) — ✅ Complete

- [x] CRUD for deals with all core fields (including PO number)
- [x] Line items with auto-calculated totals
- [x] Supplier pipeline per deal and global view
- [x] Supplier and customer master data with order rollups
- [x] Backlog add/promote/remove
- [x] Dashboard with KPI cards, analytics widgets, and upcoming deliveries
- [x] Deliveries view with severity bands
- [x] XLSX import and export with default column mapping
- [x] Deal table (Excel columns) and kanban views
- [x] Deal detail slide-over panel
- [x] Search by company, PIC, brand, inquiry
- [x] On-demand email pipeline report (Resend)
- [x] Product master data with sales rollups (`/products`)
- [x] Multi-sheet Excel import (deals, customers, suppliers, pipeline, backlog, deliveries, products, line items)
- [x] Mobile-responsive layout with LAN access (`0.0.0.0` dev server)

**Deferred from MVP (see v1.1 / v1.2):** import column mapping UI, scheduled daily email, `/analytics` page, saved views.

### v1.1

- [ ] Cloud Excel two-way sync with conflict resolution
- [ ] Email daily summary
- [ ] Full analytics page with charts
- [ ] Follow-up reminders
- [ ] Duplicate detection

### v1.2

- [ ] WhatsApp daily summary
- [ ] PDF analytics export
- [ ] Saved views and filters
- [ ] Pipeline velocity metrics
- [ ] Supplier scorecard

### v2

- [ ] Multi-user with roles (admin, editor, viewer)
- [ ] Full audit log
- [ ] Document attachments (PO, quotes)
- [ ] Activity attribution (who changed what)

---

## 7.6 Cross-Page Data Integration

See **[TAB_INTEGRATION.md](./TAB_INTEGRATION.md)** for the full cross-tab consistency guide.

| Flow | Behavior |
|------|----------|
| **Deals → Products** | Line items auto-create/link `ProductMaster` via `product_id`. Catalog fields (SKU, name, brand, category, currency) sync bidirectionally; qty/unit price stay deal-specific. |
| **Deals → Suppliers** | Supplier pipeline items auto-create/link `SupplierMaster`. Deal form includes supplier allocation with optional line-item association. Procurement state is derived on deal detail. |
| **Deals → Customers** | Customer fields on deals aggregate to Customers page (grouped by company name). Deal form includes customer search/picker. |
| **Deals ↔ Backlog** | Moving to backlog sets `is_backlogged` + creates `BacklogItem` via single service path. Promote/remove clears flag and logs activity. Supplier quote may suggest promote. |
| **Deals → Deliveries** | Deliveries filter on `progress` (not legacy status). Supplier ETA and stuck status contribute to delivery risk. |
| **Progress** | Single 6-stage `progress` field replaces redundant `status`. Customer PO and supplier PO are kept distinct. |

---

## 8. Glossary

| Term | Definition |
|------|------------|
| PIC | Person in Charge — primary contact at customer company |
| PO | Purchase Order |
| Pipeline | Collection of deals at various progress stages |
| Backlog | Deals temporarily removed from active pipeline |
| Progress | Stage within the sales pipeline (Inquiry → Delivered/Lost) |
| Line item | Individual product/service row within a deal |
| Supplier pipeline | Procurement tracking for items sourced from suppliers |
| Product catalog | `ProductMaster` records linked from deal line items |
