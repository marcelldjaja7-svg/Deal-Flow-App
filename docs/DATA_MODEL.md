# Data Model

Cross-tab consistency rules: [TAB_INTEGRATION.md](./TAB_INTEGRATION.md).

> **v1.4 update:** Backlog removed. Deal progress is 4 stages. Customer delivery is `customerDeliveryStatus` + `expectedDeliveryDate`. Supplier pipeline items use `category` only. See `prisma/schema.prisma` for the source of truth; sections below may reference legacy fields from earlier phases.

## Current enums (v1.4)

### `DealProgress`

| Value | Label |
|-------|-------|
| `inquiry` | Inquiry |
| `quote` | Quote |
| `po_received` | PO Received |
| `no_response` | No Response |

### `CustomerDeliveryStatus`

| Value | Label |
|-------|-------|
| `waiting_for_warehouse` | Waiting for Warehouse |
| `preparing_item` | Preparing Item |
| `on_delivery` | On Delivery |
| `delivered` | Delivered |

### Key `Deal` date fields

| Field | Purpose |
|-------|---------|
| `inquiryDate` | When inquiry started |
| `poDate` | When customer PO received |
| `expectedDeliveryDate` | Customer delivery target; drives ETA and Deliveries tab |

### `SupplierPipelineItem` (simplified)

| Field | Purpose |
|-------|---------|
| `supplierName` | Supplier company |
| `category` | Category of items this supplier supplies on the deal |
| `poNumber` | Optional PO issued to supplier |

### `ProductMaster` cost

| Field | Purpose |
|-------|---------|
| `costPrice` | Averaged unit cost (edited in Products master) |
| `unitCostSampleCount` | Number of samples in rolling average |

---

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    Deal ||--o{ DealLineItem : contains
    Deal ||--o{ SupplierPipelineItem : has
    Deal ||--o| BacklogItem : may_have
    Deal ||--o{ DealActivity : logs
    Deal ||--o{ StageHistory : tracks

    Deal {
        uuid id PK
        string company_name
        string pic
        string contact_tel
        string contact_email
        string location
        text inquiry
        string brand
        enum progress
        date won_date
        enum lost_reason
        date delivery_start
        date delivery_end
        text delivery_notes
        decimal deal_total
        string po_number
        string currency
        date next_action_date
        text next_action_note
        json tags
        text notes
        boolean is_backlogged
        datetime created_at
        datetime updated_at
        string excel_row_id
    }

    DealLineItem {
        uuid id PK
        uuid deal_id FK
        uuid product_id FK
        string brand
        string item_name
        decimal qty
        decimal unit_price
        decimal amount
        decimal tax_percent
        decimal total_amount
        string currency
        int sort_order
        text notes
        datetime created_at
        datetime updated_at
    }

    SupplierPipelineItem {
        uuid id PK
        uuid deal_id FK
        uuid supplier_master_id FK
        uuid line_item_id FK
        string supplier_name
        string item_description
        enum status
        string po_number
        date quote_received_date
        date po_issued_date
        date expected_delivery_date
        date actual_delivery_date
        decimal qty
        decimal amount
        string currency
        text notes
        datetime created_at
        datetime updated_at
    }

    SupplierMaster {
        uuid id PK
        string company_name
        string pic
        string contact_tel
        string contact_email
        string location
        text inquiry
        string brand
        enum progress
        text notes
        datetime created_at
        datetime updated_at
    }

    ProductMaster {
        uuid id PK
        string sku UK
        string name
        string brand
        string category
        text description
        string unit_of_measure
        decimal list_price
        decimal cost_price
        string currency
        boolean is_active
        text notes
        datetime created_at
        datetime updated_at
    }

    DealLineItem {
        uuid product_id FK
    }

    BacklogItem {
        uuid id PK
        uuid deal_id FK
        enum reason
        enum priority
        text notes
        date follow_up_date
        string owner
        datetime created_at
        datetime resolved_at
    }

    DealActivity {
        uuid id PK
        uuid deal_id FK
        enum action_type
        string field_name
        text old_value
        text new_value
        string actor
        datetime created_at
    }

    StageHistory {
        uuid id PK
        uuid deal_id FK
        enum stage
        datetime entered_at
        datetime exited_at
    }

    SyncLog {
        uuid id PK
        enum direction
        enum status
        int rows_affected
        int conflicts_count
        text error_message
        datetime started_at
        datetime completed_at
    }

    NotificationSettings {
        uuid id PK
        boolean email_enabled
        string email_recipients
        boolean whatsapp_enabled
        string whatsapp_number
        time summary_time
        string timezone
        enum summary_depth
        int supplier_stuck_threshold_days
        datetime updated_at
    }

    ExcelConnection {
        uuid id PK
        enum provider
        string workbook_url
        string worksheet_name
        json column_mapping
        string access_token_encrypted
        string refresh_token_encrypted
        datetime token_expires_at
        datetime last_sync_at
        datetime created_at
    }

    SavedView {
        uuid id PK
        string name
        string entity_type
        json filters
        json sort
        json columns
        datetime created_at
    }
```

---

## 2. Table Definitions

### 2.1 `deals`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | Primary key |
| `company_name` | VARCHAR(255) | NOT NULL | Customer company |
| `pic` | VARCHAR(255) | NOT NULL | Person in charge |
| `contact_tel` | VARCHAR(50) | | Phone number |
| `contact_email` | VARCHAR(255) | | Email address |
| `location` | VARCHAR(255) | | Geographic location |
| `inquiry` | TEXT | | Inquiry description |
| `brand` | VARCHAR(255) | | Primary brand |
| `progress` | VARCHAR(50) | NOT NULL, DEFAULT 'inquiry' | Pipeline stage (see §3.1) |
| `won_date` | DATE | | Set when progress reaches order_received+ |
| `lost_reason` | VARCHAR(50) | | Reason code if lost |
| `delivery_start` | DATE | | Delivery period start |
| `delivery_end` | DATE | | Delivery period end |
| `delivery_notes` | TEXT | | Delivery instructions |
| `deal_total` | DECIMAL(15,2) | DEFAULT 0 | Computed sum of line items |
| `currency` | VARCHAR(3) | DEFAULT 'USD' | ISO 4217 code |
| `next_action_date` | DATE | | Follow-up date |
| `next_action_note` | TEXT | | Follow-up description |
| `tags` | JSONB | DEFAULT '[]' | Array of tag strings |
| `notes` | TEXT | | Internal notes |
| `is_backlogged` | BOOLEAN | DEFAULT FALSE | In backlog queue |
| `excel_row_id` | VARCHAR(100) | | Row identifier for Excel sync |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | Last update timestamp |

**Indexes:**
- `idx_deals_company_name` ON `company_name`
- `idx_deals_progress` ON `progress`
- `idx_deals_delivery_end` ON `delivery_end`
- `idx_deals_is_backlogged` ON `is_backlogged`
- `idx_deals_excel_row_id` ON `excel_row_id`

### 2.2 `deal_line_items`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key |
| `deal_id` | UUID | FK → deals(id) ON DELETE CASCADE | Parent deal |
| `brand` | VARCHAR(255) | NOT NULL | Brand name |
| `item_name` | VARCHAR(255) | NOT NULL | Item description |
| `qty` | DECIMAL(15,4) | NOT NULL, CHECK (qty >= 0) | Quantity |
| `unit_price` | DECIMAL(15,2) | NOT NULL, CHECK (unit_price >= 0) | Unit price |
| `amount` | DECIMAL(15,2) | GENERATED | qty × unit_price |
| `tax_percent` | DECIMAL(5,2) | DEFAULT 0 | Tax percentage |
| `total_amount` | DECIMAL(15,2) | GENERATED | amount × (1 + tax_percent/100) |
| `currency` | VARCHAR(3) | | Currency (inherits from deal) |
| `sort_order` | INTEGER | DEFAULT 0 | Display order |
| `notes` | TEXT | | Line notes |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

**Indexes:**
- `idx_line_items_deal_id` ON `deal_id`

### 2.3 `supplier_pipeline_items`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key |
| `deal_id` | UUID | FK → deals(id) ON DELETE SET NULL | Optional deal link |
| `supplier_name` | VARCHAR(255) | NOT NULL | Supplier company |
| `item_description` | VARCHAR(500) | NOT NULL | Item being procured |
| `status` | VARCHAR(50) | NOT NULL, DEFAULT 'waiting_quote' | Pipeline status |
| `po_number` | VARCHAR(100) | | PO reference |
| `quote_received_date` | DATE | | Quote received |
| `po_issued_date` | DATE | | PO issued |
| `expected_delivery_date` | DATE | | Expected arrival |
| `actual_delivery_date` | DATE | | Actual delivery |
| `qty` | DECIMAL(15,4) | | Quantity |
| `amount` | DECIMAL(15,2) | | Cost |
| `currency` | VARCHAR(3) | | Currency |
| `notes` | TEXT | | Notes |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

**Indexes:**
- `idx_supplier_deal_id` ON `deal_id`
- `idx_supplier_status` ON `status`
- `idx_supplier_name` ON `supplier_name`

### 2.4 `backlog_items`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key |
| `deal_id` | UUID | FK → deals(id) ON DELETE CASCADE, UNIQUE | One backlog entry per deal |
| `reason` | VARCHAR(50) | NOT NULL | Blocker reason code |
| `priority` | VARCHAR(20) | NOT NULL, DEFAULT 'medium' | low, medium, high, critical |
| `notes` | TEXT | | Explanation |
| `follow_up_date` | DATE | | When to revisit |
| `owner` | VARCHAR(255) | | Responsible person |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `resolved_at` | TIMESTAMPTZ | | When promoted/removed |

**Indexes:**
- `idx_backlog_priority` ON `priority`
- `idx_backlog_follow_up` ON `follow_up_date`

### 2.5 `deal_activities`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key |
| `deal_id` | UUID | FK → deals(id) ON DELETE CASCADE | Parent deal |
| `action_type` | VARCHAR(50) | NOT NULL | created, updated, status_change, note_added |
| `field_name` | VARCHAR(100) | | Changed field |
| `old_value` | TEXT | | Previous value |
| `new_value` | TEXT | | New value |
| `actor` | VARCHAR(255) | DEFAULT 'system' | User or system |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |

**Indexes:**
- `idx_activity_deal_id` ON `deal_id`
- `idx_activity_created_at` ON `created_at`

### 2.6 `stage_history`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key |
| `deal_id` | UUID | FK → deals(id) ON DELETE CASCADE | Parent deal |
| `stage` | VARCHAR(50) | NOT NULL | Progress stage |
| `entered_at` | TIMESTAMPTZ | NOT NULL | When entered stage |
| `exited_at` | TIMESTAMPTZ | | When left stage |

**Indexes:**
- `idx_stage_history_deal_id` ON `deal_id`

### 2.7 `sync_logs`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key |
| `direction` | VARCHAR(20) | NOT NULL | import, export, sync_to_excel, sync_from_excel |
| `status` | VARCHAR(20) | NOT NULL | pending, success, failed, partial |
| `rows_affected` | INTEGER | DEFAULT 0 | Rows processed |
| `conflicts_count` | INTEGER | DEFAULT 0 | Conflicts detected |
| `error_message` | TEXT | | Error details if failed |
| `started_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `completed_at` | TIMESTAMPTZ | | |

### 2.8 `notification_settings`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key (singleton) |
| `email_enabled` | BOOLEAN | DEFAULT TRUE | |
| `email_recipients` | TEXT | | Comma-separated emails |
| `whatsapp_enabled` | BOOLEAN | DEFAULT FALSE | |
| `whatsapp_number` | VARCHAR(20) | | E.164 format |
| `summary_time` | TIME | DEFAULT '08:00' | Daily send time |
| `timezone` | VARCHAR(50) | DEFAULT 'UTC' | IANA timezone |
| `summary_depth` | VARCHAR(20) | DEFAULT 'standard' | brief, standard, detailed |
| `supplier_stuck_threshold_days` | INTEGER | DEFAULT 7 | Days before "stuck" |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

### 2.9 `excel_connections`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key (singleton) |
| `provider` | VARCHAR(50) | NOT NULL | microsoft, google |
| `workbook_url` | TEXT | | Cloud workbook URL |
| `worksheet_name` | VARCHAR(255) | DEFAULT 'Sheet1' | Target worksheet |
| `column_mapping` | JSONB | | Header → field mapping |
| `access_token_encrypted` | TEXT | | Encrypted OAuth token |
| `refresh_token_encrypted` | TEXT | | Encrypted refresh token |
| `token_expires_at` | TIMESTAMPTZ | | Token expiry |
| `last_sync_at` | TIMESTAMPTZ | | Last successful sync |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |

### 2.10 `saved_views`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PK | Primary key |
| `name` | VARCHAR(100) | NOT NULL | View name |
| `entity_type` | VARCHAR(50) | NOT NULL | deals, suppliers, backlog |
| `filters` | JSONB | DEFAULT '{}' | Filter configuration |
| `sort` | JSONB | DEFAULT '{}' | Sort configuration |
| `columns` | JSONB | DEFAULT '[]' | Visible columns |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |

---

## 3. Enumerations

### 3.1 Deal Progress

Six-stage pipeline (status field removed — progress is the single workflow dimension):

```sql
CREATE TYPE deal_progress AS ENUM (
  'inquiry',
  'quote',
  'order_received',
  'on_delivery',
  'delivered',
  'lost'
);
```

**Legacy migration mapping:** `quoting`/`negotiation` → `quote`; `won` → `order_received`; `in_delivery` → `on_delivery`; `completed` → `delivered`; former `status: lost` → `progress: lost`.

### 3.2 Lost Reason

```sql
CREATE TYPE lost_reason AS ENUM (
  'price',
  'competitor',
  'timing',
  'no_budget',
  'no_response',
  'scope_change',
  'other'
);
```

### 3.4 Supplier Status

```sql
CREATE TYPE supplier_status AS ENUM (
  'waiting_quote',
  'po_issued',
  'on_delivery',
  'delivered'
);
```

### 3.5 Backlog Reason

```sql
CREATE TYPE backlog_reason AS ENUM (
  'waiting_quote',
  'internal_approval',
  'supplier_delay',
  'customer_hold',
  'budget_pending',
  'other'
);
```

### 3.6 Backlog Priority

```sql
CREATE TYPE backlog_priority AS ENUM ('low', 'medium', 'high', 'critical');
```

---

## 4. Computed Fields

### 4.1 Line Item Calculations

```sql
-- amount (stored generated column or trigger)
amount = qty * unit_price

-- total_amount
total_amount = amount * (1 + COALESCE(tax_percent, 0) / 100)
```

### 4.2 Deal Total

Recalculated on line item insert/update/delete:

```sql
UPDATE deals
SET deal_total = (
  SELECT COALESCE(SUM(total_amount), 0)
  FROM deal_line_items
  WHERE deal_id = deals.id
),
updated_at = NOW()
WHERE id = :deal_id;
```

### 4.3 Days in Stage

```sql
-- For display, not stored
days_in_stage = EXTRACT(DAY FROM NOW() - stage_history.entered_at)
WHERE stage_history.exited_at IS NULL
```

### 4.4 Days Until Delivery

```sql
days_until_delivery = delivery_end - CURRENT_DATE
-- Negative = overdue
```

### 4.5 Days in Backlog

```sql
days_in_backlog = EXTRACT(DAY FROM NOW() - backlog_items.created_at)
WHERE resolved_at IS NULL
```

---

## 5. Excel Column Mapping

### 5.1 Default Mapping (Deal-Level)

| Excel Column | App Table | App Field | Transform |
|--------------|-----------|-----------|-----------|
| Company Name | deals | company_name | trim |
| PIC | deals | pic | trim |
| Contact Tel | deals | contact_tel | trim |
| Contact Email | deals | contact_email | lowercase, trim |
| Project Location | deals | location | trim |
| Location | deals | location | trim (alias) |
| Inquiry | deals | inquiry | trim |
| Brand | deals | brand | trim |
| Progress | deals | progress | map_to_enum (see §5.3) |
| Deal Status | deals | status | map_to_enum |
| PO Number | deals | po_number | trim |
| Qty | deal_line_items | qty | aggregated on export |
| Amount | deal_line_items | amount | aggregated on export |
| Total Amount | deals / line items | deal_total / total_amount | aggregated on export |
| Delivery Status | — | derived | computed from progress + delivery_end |

### 5.2 Optional Line Item Columns

If Excel contains line item data (one row per line item, with deal repeated):

| Excel Column | App Table | App Field | Transform |
|--------------|-----------|-----------|-----------|
| Brand | deal_line_items | brand | trim |
| Item | deal_line_items | item_name | trim |
| Qty | deal_line_items | qty | parse_decimal |
| Unit Price | deal_line_items | unit_price | parse_decimal |
| Amount | deal_line_items | amount | parse_decimal (or compute) |
| Total | deal_line_items | total_amount | parse_decimal (or compute) |

### 5.3 Progress Value Mapping

Excel may use human-readable labels. Map on import:

| Excel Value (case-insensitive) | App Enum |
|-------------------------------|----------|
| inquiry, new, lead | inquiry |
| quoting, quote, quotation | quoting |
| negotiation, negotiating | negotiation |
| order received, order, po received | order_received |
| won, closed won | won |
| in delivery, delivering, shipping | in_delivery |
| completed, done, closed | completed |
| lost, closed lost, cancelled | lost |

### 5.4 Export Layout

Export produces XLSX with sheets:

1. **Deals** — Company Name, PIC, contacts, location, inquiry, brand, qty/amount/total, status, PO, delivery status, progress, delivery dates
2. **Line Items** — Company Name, SKU, Brand, Item, Qty, Unit Price, Total
3. **Suppliers** — Company Name, PIC, contacts, location, brand, status, notes
4. **Supplier Pipeline** — Company Name, Supplier, Item Description, Status, PO#, Qty, Amount, Expected Delivery
5. **Backlog** — Company Name, Reason, Priority, Follow Up Date, Owner, Notes
6. **Deliveries** — Company Name, Delivery Start/End, Notes, Progress
7. **Products** — SKU, Product Name, Brand, Category, Description, Unit, List/Cost Price, Currency, Active, Notes

### 5.5 Multi-Sheet Import

Import reads sheets by name (case-insensitive aliases supported):

| Sheet | Aliases | Target |
|-------|---------|--------|
| Deals | Deal | `deals` table |
| Line Items | Items | `deal_line_items` (matched by Company Name) |
| Customers | Customer | `deals` contact upsert |
| Suppliers | Supplier Directory | `supplier_masters` |
| Supplier Pipeline | Pipeline, Procurement | `supplier_pipeline_items` |
| Backlog | — | `backlog_items` + `is_backlogged` |
| Deliveries | Delivery | `deals` delivery fields |
| Products | Product Catalog | `product_masters` |

Single-sheet workbooks without named sheets are treated as **Deals**.

---

## 6. Validation Rules

### 6.1 Deal Validation

| Field | Rule | Error Message |
|-------|------|---------------|
| company_name | required, max 255 chars | "Company name is required" |
| pic | required, max 255 chars | "PIC is required" |
| contact_email | valid email format if provided | "Invalid email format" |
| progress | valid enum value | "Invalid progress stage" |
| won_date | required if progress ∈ order_received+ | "Won date required for won deals" |
| lost_reason | required if progress = lost | "Lost reason required" |
| delivery_start | required if progress ≥ order_received | "Delivery start date required" |
| delivery_end | required if progress ≥ order_received | "Delivery end date required" |
| delivery_end | ≥ delivery_start | "Delivery end must be after start" |

### 6.2 Line Item Validation

| Field | Rule | Error Message |
|-------|------|---------------|
| brand | required | "Brand is required" |
| item_name | required | "Item name is required" |
| qty | required, ≥ 0 | "Quantity must be zero or positive" |
| unit_price | required, ≥ 0 | "Unit price must be zero or positive" |
| tax_percent | 0–100 if provided | "Tax must be between 0 and 100" |

### 6.3 Supplier Pipeline Validation

| Field | Rule | Error Message |
|-------|------|---------------|
| supplier_name | required | "Supplier name is required" |
| item_description | required | "Item description is required" |
| status | valid enum | "Invalid supplier status" |
| po_number | required if status ≥ po_issued | "PO number required" |
| expected_delivery_date | required if status = on_delivery | "Expected delivery date required" |
| actual_delivery_date | required if status = delivered | "Actual delivery date required" |

### 6.4 Backlog Validation

| Field | Rule | Error Message |
|-------|------|---------------|
| deal_id | required, unique (one backlog per deal) | "Deal already in backlog" |
| reason | required, valid enum | "Reason is required" |
| priority | required, valid enum | "Priority is required" |

### 6.5 Stage Transition Rules

| From | To | Additional Requirements |
|------|----|-----------------------|
| any active pipeline stage | order_received | Prompt for delivery period |
| any active pipeline stage | on_delivery | Typically after procurement starts |
| any active pipeline stage | lost | Require lost_reason |
| order_received+ | delivered | Delivery period should be complete |

**Note:** There is no separate `status` field. Use `progress` only. See [TAB_INTEGRATION.md](./TAB_INTEGRATION.md).

---

## 7. Database Triggers

### 7.1 Update `updated_at`

```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to: deals, deal_line_items, supplier_pipeline_items
```

### 7.2 Recalculate Deal Total

```sql
CREATE OR REPLACE FUNCTION recalculate_deal_total()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE deals
  SET deal_total = (
    SELECT COALESCE(SUM(total_amount), 0)
    FROM deal_line_items
    WHERE deal_id = COALESCE(NEW.deal_id, OLD.deal_id)
  )
  WHERE id = COALESCE(NEW.deal_id, OLD.deal_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on deal_line_items INSERT, UPDATE, DELETE
```

### 7.3 Log Stage Changes

```sql
CREATE OR REPLACE FUNCTION log_stage_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.progress IS DISTINCT FROM NEW.progress THEN
    -- Close previous stage
    UPDATE stage_history
    SET exited_at = NOW()
    WHERE deal_id = NEW.id AND exited_at IS NULL;
    
    -- Open new stage
    INSERT INTO stage_history (deal_id, stage, entered_at)
    VALUES (NEW.id, NEW.progress, NOW());
    
    -- Log activity
    INSERT INTO deal_activities (deal_id, action_type, field_name, old_value, new_value)
    VALUES (NEW.id, 'status_change', 'progress', OLD.progress, NEW.progress);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on deals UPDATE
```

### 7.4 Set Backlog Flag

```sql
CREATE OR REPLACE FUNCTION set_backlog_flag()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE deals SET is_backlogged = TRUE WHERE id = NEW.deal_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE deals SET is_backlogged = FALSE WHERE id = OLD.deal_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on backlog_items INSERT, DELETE
```

---

## 8. Sample Queries

### 8.1 Dashboard KPIs

```sql
-- Open pipeline deals (not backlogged, not closed)
SELECT COUNT(*), COALESCE(SUM(deal_total), 0)
FROM deals
WHERE progress NOT IN ('delivered', 'lost')
  AND is_backlogged = FALSE;

-- Won this month (order_received+ with won_date in current month)
SELECT COUNT(*), COALESCE(SUM(deal_total), 0)
FROM deals
WHERE progress IN ('order_received', 'on_delivery', 'delivered')
  AND won_date >= DATE_TRUNC('month', CURRENT_DATE);

-- Win rate (90 days) — closed outcomes only
SELECT
  COUNT(*) FILTER (WHERE progress IN ('order_received', 'on_delivery', 'delivered')) * 100.0 /
  NULLIF(COUNT(*) FILTER (WHERE progress IN ('order_received', 'on_delivery', 'delivered', 'lost')), 0)
FROM deals
WHERE updated_at >= CURRENT_DATE - INTERVAL '90 days';
```

### 8.2 Upcoming Deliveries

```sql
SELECT d.*, (d.delivery_end - CURRENT_DATE) AS days_remaining
FROM deals d
WHERE d.progress IN ('order_received', 'on_delivery')
  AND d.delivery_end IS NOT NULL
  AND d.delivery_end <= CURRENT_DATE + INTERVAL '14 days'
ORDER BY d.delivery_end ASC;
```

### 8.3 Supplier Items Stuck

```sql
SELECT s.*, (CURRENT_DATE - s.updated_at::date) AS days_in_status
FROM supplier_pipeline_items s
WHERE s.status != 'delivered'
  AND s.updated_at < NOW() - INTERVAL '7 days'
ORDER BY days_in_status DESC;
```

### 8.4 Pipeline Funnel

```sql
SELECT progress, COUNT(*), COALESCE(SUM(deal_total), 0)
FROM deals
WHERE progress NOT IN ('delivered', 'lost')
  AND is_backlogged = FALSE
GROUP BY progress
ORDER BY ARRAY_POSITION(
  ARRAY['inquiry','quote','order_received','on_delivery'],
  progress
);
```

### 8.5 Pipeline Velocity

```sql
SELECT
  stage,
  AVG(EXTRACT(DAY FROM exited_at - entered_at)) AS avg_days
FROM stage_history
WHERE exited_at IS NOT NULL
GROUP BY stage
ORDER BY avg_days DESC;
```

---

## 9. Migration Notes

### 9.1 Initial Schema

Use a migration tool (Prisma, Drizzle, or raw SQL migrations) to create tables in order:

1. Enumerations
2. `deals`
3. `deal_line_items`
4. `supplier_pipeline_items`
5. `supplier_masters`
6. `backlog_items`
7. `deal_activities`
8. `stage_history`
9. `sync_logs`
10. `notification_settings`
11. `excel_connections`
12. `saved_views`
13. `notification_logs`

### 9.2 Seed Data

- Default `notification_settings` row
- Sample deals, line items, supplier pipeline items, supplier masters, and backlog entry (dev only)

### 9.3 SQLite Alternative

For MVP or local development, SQLite can be used with minor adjustments:
- Replace UUID with TEXT
- Replace JSONB with TEXT (JSON strings)
- Replace TIMESTAMPTZ with TEXT (ISO 8601)
- Replace generated columns with application-level computation
