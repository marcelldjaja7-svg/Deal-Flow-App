-- Migrate deal progress values to simplified 6-stage pipeline
UPDATE deals SET progress = 'quote' WHERE progress IN ('quoting', 'negotiation');
UPDATE deals SET progress = 'order_received' WHERE progress = 'won';
UPDATE deals SET progress = 'on_delivery' WHERE progress = 'in_delivery';
UPDATE deals SET progress = 'delivered' WHERE progress = 'completed';
UPDATE deals SET progress = 'lost' WHERE status = 'lost' AND progress NOT IN ('lost');

-- Set wonDate for order_received deals missing it
UPDATE deals SET won_date = COALESCE(won_date, updated_at) WHERE progress IN ('order_received', 'on_delivery', 'delivered') AND won_date IS NULL;

UPDATE stage_history SET stage = 'quote' WHERE stage IN ('quoting', 'negotiation');
UPDATE stage_history SET stage = 'order_received' WHERE stage = 'won';
UPDATE stage_history SET stage = 'on_delivery' WHERE stage = 'in_delivery';
UPDATE stage_history SET stage = 'delivered' WHERE stage = 'completed';

-- Drop status column (SQLite 3.35+)
-- Prisma will recreate table if needed; use ALTER for compatible SQLite
CREATE TABLE "deals_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "company_name" TEXT NOT NULL,
    "pic" TEXT NOT NULL,
    "contact_tel" TEXT,
    "contact_email" TEXT,
    "location" TEXT,
    "inquiry" TEXT,
    "brand" TEXT,
    "progress" TEXT NOT NULL DEFAULT 'inquiry',
    "won_date" DATETIME,
    "lost_reason" TEXT,
    "delivery_start" DATETIME,
    "delivery_end" DATETIME,
    "delivery_notes" TEXT,
    "deal_total" DECIMAL NOT NULL DEFAULT 0,
    "po_number" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "next_action_date" DATETIME,
    "next_action_note" TEXT,
    "tags" JSONB,
    "notes" TEXT,
    "is_backlogged" BOOLEAN NOT NULL DEFAULT false,
    "excel_row_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

INSERT INTO "deals_new" (
    "id", "company_name", "pic", "contact_tel", "contact_email", "location",
    "inquiry", "brand", "progress", "won_date", "lost_reason",
    "delivery_start", "delivery_end", "delivery_notes", "deal_total", "po_number",
    "currency", "next_action_date", "next_action_note", "tags", "notes",
    "is_backlogged", "excel_row_id", "created_at", "updated_at"
)
SELECT
    "id", "company_name", "pic", "contact_tel", "contact_email", "location",
    "inquiry", "brand", "progress", "won_date", "lost_reason",
    "delivery_start", "delivery_end", "delivery_notes", "deal_total", "po_number",
    "currency", "next_action_date", "next_action_note", "tags", "notes",
    "is_backlogged", "excel_row_id", "created_at", "updated_at"
FROM "deals";

DROP TABLE "deals";
ALTER TABLE "deals_new" RENAME TO "deals";

CREATE INDEX "deals_company_name_idx" ON "deals"("company_name");
CREATE INDEX "deals_progress_idx" ON "deals"("progress");
CREATE INDEX "deals_delivery_end_idx" ON "deals"("delivery_end");
CREATE INDEX "deals_is_backlogged_idx" ON "deals"("is_backlogged");
CREATE INDEX "deals_excel_row_id_idx" ON "deals"("excel_row_id");

-- Add supplier FK columns to pipeline items
ALTER TABLE "supplier_pipeline_items" ADD COLUMN "supplier_master_id" TEXT;
ALTER TABLE "supplier_pipeline_items" ADD COLUMN "line_item_id" TEXT;

CREATE INDEX "supplier_pipeline_items_supplier_master_id_idx" ON "supplier_pipeline_items"("supplier_master_id");
CREATE INDEX "supplier_pipeline_items_line_item_id_idx" ON "supplier_pipeline_items"("line_item_id");

-- Backfill supplier_master_id from name match
UPDATE supplier_pipeline_items
SET supplier_master_id = (
    SELECT sm.id FROM supplier_masters sm
    WHERE LOWER(TRIM(sm.company_name)) = LOWER(TRIM(supplier_pipeline_items.supplier_name))
    LIMIT 1
);
