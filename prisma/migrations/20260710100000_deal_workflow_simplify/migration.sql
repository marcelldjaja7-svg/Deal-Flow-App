-- Deal workflow simplification: progress, delivery status, remove backlog

PRAGMA foreign_keys=OFF;

DROP TABLE IF EXISTS "backlog_items";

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
    "customer_delivery_status" TEXT,
    "expected_delivery_date" DATETIME,
    "delivery_start" DATETIME,
    "delivery_end" DATETIME,
    "delivery_notes" TEXT,
    "deal_total" DECIMAL NOT NULL DEFAULT 0,
    "po_number" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "inquiry_date" DATETIME,
    "po_date" DATETIME,
    "tags" JSONB,
    "notes" TEXT,
    "excel_row_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

INSERT INTO "deals_new" (
    "id", "company_name", "pic", "contact_tel", "contact_email", "location",
    "inquiry", "brand", "progress", "won_date", "lost_reason",
    "customer_delivery_status", "expected_delivery_date",
    "delivery_start", "delivery_end", "delivery_notes", "deal_total", "po_number",
    "currency", "inquiry_date", "po_date", "tags", "notes", "excel_row_id",
    "created_at", "updated_at"
)
SELECT
    "id", "company_name", "pic", "contact_tel", "contact_email", "location",
    "inquiry", "brand",
    CASE "progress"
        WHEN 'inquiry' THEN 'inquiry'
        WHEN 'quote' THEN 'quote'
        WHEN 'order_received' THEN 'po_received'
        WHEN 'on_delivery' THEN 'po_received'
        WHEN 'delivered' THEN 'po_received'
        WHEN 'lost' THEN 'no_response'
        ELSE 'inquiry'
    END,
    "won_date", "lost_reason",
    CASE "progress"
        WHEN 'on_delivery' THEN 'on_delivery'
        WHEN 'delivered' THEN 'delivered'
        ELSE NULL
    END,
    COALESCE("delivery_end", "delivery_start"),
    "delivery_start", "delivery_end", "delivery_notes", "deal_total", "po_number",
    "currency", "next_action_date",
    CASE
        WHEN "progress" IN ('order_received', 'on_delivery', 'delivered') THEN COALESCE("won_date", "updated_at")
        ELSE NULL
    END,
    "tags", "notes", "excel_row_id", "created_at", "updated_at"
FROM "deals";

DROP TABLE "deals";
ALTER TABLE "deals_new" RENAME TO "deals";

CREATE INDEX "deals_company_name_idx" ON "deals"("company_name");
CREATE INDEX "deals_progress_idx" ON "deals"("progress");
CREATE INDEX "deals_expected_delivery_date_idx" ON "deals"("expected_delivery_date");
CREATE INDEX "deals_customer_delivery_status_idx" ON "deals"("customer_delivery_status");
CREATE INDEX "deals_excel_row_id_idx" ON "deals"("excel_row_id");

CREATE TABLE "supplier_pipeline_items_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deal_id" TEXT,
    "supplier_master_id" TEXT,
    "supplier_name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "po_number" TEXT,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "supplier_pipeline_items_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "supplier_pipeline_items_supplier_master_id_fkey" FOREIGN KEY ("supplier_master_id") REFERENCES "supplier_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

INSERT INTO "supplier_pipeline_items_new" (
    "id", "deal_id", "supplier_master_id", "supplier_name", "category",
    "po_number", "notes", "created_at", "updated_at"
)
SELECT
    "id", "deal_id", "supplier_master_id", "supplier_name",
    COALESCE(NULLIF(TRIM("item_description"), ''), 'General'),
    "po_number", "notes", "created_at", "updated_at"
FROM "supplier_pipeline_items";

DROP TABLE "supplier_pipeline_items";
ALTER TABLE "supplier_pipeline_items_new" RENAME TO "supplier_pipeline_items";

CREATE INDEX "supplier_pipeline_items_deal_id_idx" ON "supplier_pipeline_items"("deal_id");
CREATE INDEX "supplier_pipeline_items_supplier_master_id_idx" ON "supplier_pipeline_items"("supplier_master_id");
CREATE INDEX "supplier_pipeline_items_supplier_name_idx" ON "supplier_pipeline_items"("supplier_name");
CREATE INDEX "supplier_pipeline_items_category_idx" ON "supplier_pipeline_items"("category");

CREATE TABLE "supplier_masters_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "company_name" TEXT NOT NULL,
    "pic" TEXT,
    "contact_tel" TEXT,
    "contact_email" TEXT,
    "location" TEXT,
    "inquiry" TEXT,
    "brand" TEXT,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

INSERT INTO "supplier_masters_new" (
    "id", "company_name", "pic", "contact_tel", "contact_email",
    "location", "inquiry", "brand", "notes", "created_at", "updated_at"
)
SELECT
    "id", "company_name", "pic", "contact_tel", "contact_email",
    "location", "inquiry", "brand", "notes", "created_at", "updated_at"
FROM "supplier_masters";

DROP TABLE "supplier_masters";
ALTER TABLE "supplier_masters_new" RENAME TO "supplier_masters";
CREATE INDEX "supplier_masters_company_name_idx" ON "supplier_masters"("company_name");

ALTER TABLE "product_masters" ADD COLUMN "unit_cost_sample_count" INTEGER NOT NULL DEFAULT 0;

UPDATE "stage_history" SET "stage" = CASE "stage"
    WHEN 'order_received' THEN 'po_received'
    WHEN 'on_delivery' THEN 'po_received'
    WHEN 'delivered' THEN 'po_received'
    WHEN 'lost' THEN 'no_response'
    ELSE "stage"
END;

PRAGMA foreign_keys=ON;
