# Product Requirements — Deal Flow (ERP Sales & Deals Tracker)

> **v1.4 workflow (current):** Deal progress is `inquiry` → `quote` → `po_received` / `no_response`. Customer delivery uses `customerDeliveryStatus` + `expectedDeliveryDate` (ETA). Backlog removed. Supplier deal allocations are `category` only. Supplier Pipeline shows GPM from Products unit cost. Sections below may describe earlier v1.3 fields — see [TAB_INTEGRATION.md](./TAB_INTEGRATION.md) and `prisma/schema.prisma`.

## 1. Overview

### 1.1 Purpose

The ERP Sales & Deals Tracker is a professional web application that elevates Excel-based sales and deal tracking. It maintains a live link to an existing Excel workbook while providing structured deal management, supplier pipeline GPM visibility, analytics, delivery monitoring, and automated daily summaries.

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
| `customer_delivery_status` | enum | no | Warehouse → delivery lifecycle (see §2.1.2) |
| `expected_delivery_date` | date | no | Customer delivery target; drives ETA and Deliveries tab |
| `inquiry_date` | date | no | When inquiry started |
| `po_date` | date | no | When customer PO received |
| `won_date` | date | conditional | Set when progress reaches `po_received` |
| `lost_reason` | enum | conditional | Used with `no_response` progress (see §7.5) |
| `delivery_start` | date | no | Legacy delivery window start (optional) |
| `delivery_end` | date | no | Legacy delivery window end (optional) |
| `delivery_notes` | text | no | SLA notes, special delivery instructions |
| `deal_total` | decimal | computed | Sum of line item totals |
| `currency` | string | no | ISO 4217 code (default: user setting) |
| `tags` | string[] | no | Freeform labels for filtering |
| `notes` | text | no | Internal notes |
| `created_at` | datetime | auto | Record creation timestamp |
| `updated_at` | datetime | auto | Last modification timestamp |

#### 2.1.1 Deal Progress Stages (v1.4)

| Stage | Label | Description |
|-------|-------|-------------|
| `inquiry` | Inquiry | Initial customer inquiry received |
| `quote` | Quote | Quotation prepared or sent |
| `po_received` | PO Received | Customer PO confirmed |
| `no_response` | No Response | Deal stalled or closed without PO |

#### 2.1.2 Customer Delivery Status

Used after PO received; separate from sales progress:

| Status | Label |
|--------|-------|
| `waiting_for_warehouse` | Waiting for Warehouse |
| `preparing_item` | Preparing Item |
| `on_delivery` | On Delivery |
| `delivered` | Delivered |

Sales progress:

```
inquiry → quote → po_received
                 ↘ no_response (stalled / closed without PO)
```

When a deal reaches `po_received`:

1. Record `po_date` and `won_date` (default: today)
2. Set `customer_delivery_status` (default: `waiting_for_warehouse`)
3. Set `expected_delivery_date` for ETA and Deliveries tab

**Removed:** separate `status` field, backlog queue, `next_action_*` fields.

#### 2.1.3 PO Received Flow

When a deal transitions to `po_received`:

1. Prompt for `po_date`, `expected_delivery_date`, and optional `delivery_notes`
2. Set initial `customer_delivery_status`
3. Deal appears in Deliveries view based on `expected_delivery_date` and delivery status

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

### 2.4 Backlog Item (removed in v1.4)

Backlog was removed. Use deal progress `no_response` with `lost_reason` for stalled deals, or keep deals in `quote` / `inquiry` with notes and tags.

---

## 3. Feature Requirements

### 3.1 Deal Flow Tracking

#### 3.1.1 Deal List (Table View)

- Display all deals in a sortable, filterable data table
- Default columns: Company Name, PIC, Brand, Progress, Delivery Status, Deal Total, Expected Delivery, Inquiry Date, PO Date
- Column visibility toggle (user preference)
- Row click opens deal detail slide-over panel
- Inline progress dropdown for quick status updates
- Bulk actions: change progress, add tag, export selected

**Acceptance criteria:**
- [ ] Table loads within 2s for up to 1,000 deals
- [ ] Sorting works on all visible columns
- [ ] Filters persist in URL query params
- [ ] Bulk update applies to all selected rows with confirmation

#### 3.1.2 Deal Kanban View

- Columns represent progress stages
- Cards show: company name, brand, deal total, expected delivery (if set), delivery status
- Drag-and-drop to change progress stage
- Card click opens detail panel
- Column totals: count and sum of deal values

**Acceptance criteria:**
- [ ] Drag-and-drop updates progress with optimistic UI
- [ ] `po_received` transition prompts PO date and expected delivery
- [ ] Kanban and table views share same filtered dataset

#### 3.1.3 Deal Detail Panel

Slide-over panel (right side) containing:

1. **Header:** Company name, progress badge, deal total
2. **Contact section:** PIC, tel, email, location
3. **Inquiry section:** Inquiry text, brand, inquiry date, tags, notes
4. **Line items table:** Brand, item, qty, unit price, amount, total — with add/edit/delete
5. **Supplier allocations:** Supplier + category per row (GPM computed on Supplier Pipeline tab)
6. **Delivery section:** Customer delivery status, expected delivery date, ETA preview, PO date
7. **Won/Lost section:** Won date, lost reason (when `no_response`)
8. **Activity timeline:** Status changes, field edits, notes added
9. **Actions:** Edit, delete (with confirm)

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
- Add supplier row: supplier name, category
- Optional PO number per allocation

#### 3.2.2 Global Supplier Pipeline View

- Dedicated nav item: **Suppliers**
- Table of supplier allocations across deals with GPM rollups
- Columns: Supplier, Category, Deal (link), Revenue, Unit Cost, GPM %, GPM $
- Filters: supplier name, category, deal
- GPM uses Products master `costPrice` matched by line-item product category

### 3.3 Analytics Dashboard

#### 3.3.1 Dashboard (Home)

Primary landing page with at-a-glance metrics:

**KPI cards (top row):**
- Open deals (count + total value)
- Won this month (count + value)
- Win rate (rolling 90 days)
- Deals with `no_response` progress

**Charts (middle section):**
- Pipeline funnel: deal count and value by progress stage
- Won vs lost trend (monthly bar chart, last 6 months)
- Revenue by brand (horizontal bar, top 10)

**Widgets (bottom section):**
- Upcoming deliveries (next 7 days) — see §3.4
- Deals in `no_response` progress
- Supplier pipeline GPM summary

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
- Supplier GPM rollups by category
- Export: PDF snapshot or Excel download of current analytics view

**Acceptance criteria:**
- [ ] All charts support period filter (7d, 30d, 90d, YTD, custom)
- [ ] Export produces readable PDF/Excel matching on-screen data

### 3.4 Delivery Alerts & Upcoming Deliveries

#### 3.4.1 Upcoming Deliveries View

Dedicated nav item: **Deliveries**

Shows deals with `expected_delivery_date` approaching or past due, filtered by `customer_delivery_status`.

**Severity bands:**

| Band | Condition | Visual |
|------|-----------|--------|
| Overdue | `expected_delivery_date < today` and not `delivered` | Red indicator |
| Due this week | within 7 days | Amber indicator |
| Due next week | within 8–14 days | Neutral/blue indicator |

**Table columns:** Company, Brand, Expected Delivery, Delivery Status, Days Remaining, Progress, Deal Total, PIC, Location

**Configuration (Settings):**
- Alert window: 7 / 14 / 30 days (default: 14)
- Include completed deals: yes/no (default: no)

**Nav badge:** Count of overdue + due-this-week deals on Deliveries nav item.

**Acceptance criteria:**
- [ ] Overdue deals always appear at top, sorted by days overdue desc
- [ ] Badge count matches overdue + due-this-week count
- [ ] Changing delivery dates immediately updates this view

### 3.5 Backlog (removed in v1.4)

Use deal progress `no_response` and notes/tags instead of a separate backlog queue. See [TAB_INTEGRATION.md](./TAB_INTEGRATION.md).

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

- App is source of truth for structured relational data (line items, supplier allocations, products)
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
3. **No-response deals:** Deals in `no_response` progress
4. **Supplier pipeline:** GPM highlights and low-margin categories
5. **Footer:** Link to open app

#### 3.7.3 WhatsApp Summary

Plain-text message (character-limited, ~1,600 chars):

```
📊 Daily Pipeline Summary — [Date]

Pipeline: [X] open deals ($[total])
Won this month: [X] ($[total])

⚠️ Deliveries:
- [Company] due [date] (overdue/due soon)
...

📋 No response: [X] deals

🏭 Suppliers: [X] categories tracked (GPM rollups)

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
- Results grouped by type (Deals, Suppliers, Products)
- Keyboard shortcut: `Cmd/Ctrl + K`

### 4.2 Follow-Up Reminders (removed in v1.4)

Use deal notes, tags, and `no_response` progress instead of `next_action_date` fields.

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
| Supplier Pipeline | `/suppliers` | GPM rollups by supplier allocation |
| Deliveries | `/deliveries` | Upcoming and overdue customer deliveries |
| Analytics | `/analytics` | Full analytics page *(v1.2 — not in MVP)* |
| Settings | `/settings` | Multi-sheet Excel import/export, email reports, LAN/mobile guide |

### 5.2 Information Architecture Diagram

```mermaid
flowchart TB
    subgraph nav [Primary Navigation]
        Dashboard
        Deals
        Suppliers
        Deliveries
        Analytics
        Settings
    end
    Deals --> DealDetail
    DealDetail --> LineItems
    DealDetail --> SupplierAllocations
    DealDetail --> CustomerDelivery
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

### 6.1 New Inquiry to PO Received

1. Customer sends inquiry
2. User clicks **+ New Deal**, enters company, PIC, inquiry, brand, inquiry date
3. Deal created at `inquiry` stage
4. User adds line items (brand, item, qty, unit price)
5. User advances to `quote`, adds supplier allocations (supplier + category)
6. User sends quote to customer
7. Customer confirms → user advances to `po_received`
8. App prompts: PO date, expected delivery date, initial delivery status
9. Deal appears in Deliveries view
10. User updates `customer_delivery_status` through warehouse → delivered

### 6.2 Stalled Deal → No Response

1. Deal stuck waiting for customer after quote
2. User advances progress to `no_response` with `lost_reason`
3. Deal remains visible in pipeline filters but excluded from open-deal KPIs as configured

### 6.3 Daily Review via Notification

1. User receives email/WhatsApp at 08:00
2. Summary shows overdue deliveries and no-response deals
3. User clicks app link, reviews Deliveries and Deals
4. Takes action on overdue items

---

## 7. Acceptance Criteria Summary

### MVP (Phase 1) — ✅ Complete

- [x] CRUD for deals with all core fields (including PO number)
- [x] Line items with auto-calculated totals
- [x] Supplier pipeline per deal and global GPM view
- [x] Dashboard with KPI cards, analytics widgets, and upcoming deliveries
- [x] Deliveries view with severity bands
- [x] XLSX import and export with default column mapping
- [x] Deal table (Excel columns) and kanban views
- [x] Deal detail slide-over panel
- [x] Search by company, PIC, brand, inquiry
- [x] On-demand email pipeline report (Resend)
- [x] Product master data with sales rollups (`/products`)
- [x] Multi-sheet Excel import (deals, customers, suppliers, pipeline, deliveries, products, line items)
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
| **Deals → Suppliers** | Supplier allocations (supplier + category) auto-link `SupplierMaster`. GPM computed on Supplier Pipeline from Products unit cost. |
| **Deals → Customers** | Customer fields on deals aggregate to Customers page (grouped by company name). Deal form includes customer search/picker. |
| **Deals → Deliveries** | Deliveries driven by `expected_delivery_date` and `customer_delivery_status`. |
| **Progress** | Four-stage `progress` field (`inquiry` → `quote` → `po_received` / `no_response`). Customer delivery is a separate enum. |

---

## 8. Glossary

| Term | Definition |
|------|------------|
| PIC | Person in Charge — primary contact at customer company |
| PO | Purchase Order |
| Pipeline | Collection of deals at various progress stages |
| Progress | Sales stage: Inquiry → Quote → PO Received / No Response |
| Customer delivery | Warehouse-to-customer status separate from sales progress |
| Line item | Individual product/service row within a deal |
| Supplier pipeline | Procurement tracking for items sourced from suppliers |
| Product catalog | `ProductMaster` records linked from deal line items |
