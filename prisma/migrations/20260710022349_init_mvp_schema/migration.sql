-- CreateTable
CREATE TABLE "deals" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "company_name" TEXT NOT NULL,
    "pic" TEXT NOT NULL,
    "contact_tel" TEXT,
    "contact_email" TEXT,
    "location" TEXT,
    "inquiry" TEXT,
    "brand" TEXT,
    "progress" TEXT NOT NULL DEFAULT 'inquiry',
    "status" TEXT NOT NULL DEFAULT 'open',
    "won_date" DATETIME,
    "lost_reason" TEXT,
    "delivery_start" DATETIME,
    "delivery_end" DATETIME,
    "delivery_notes" TEXT,
    "deal_total" DECIMAL NOT NULL DEFAULT 0,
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

-- CreateTable
CREATE TABLE "deal_line_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deal_id" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "item_name" TEXT NOT NULL,
    "qty" DECIMAL NOT NULL,
    "unit_price" DECIMAL NOT NULL,
    "amount" DECIMAL NOT NULL DEFAULT 0,
    "tax_percent" DECIMAL NOT NULL DEFAULT 0,
    "total_amount" DECIMAL NOT NULL DEFAULT 0,
    "currency" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "deal_line_items_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "supplier_pipeline_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deal_id" TEXT,
    "supplier_name" TEXT NOT NULL,
    "item_description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'waiting_quote',
    "po_number" TEXT,
    "quote_received_date" DATETIME,
    "po_issued_date" DATETIME,
    "expected_delivery_date" DATETIME,
    "actual_delivery_date" DATETIME,
    "qty" DECIMAL,
    "amount" DECIMAL,
    "currency" TEXT,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "supplier_pipeline_items_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "backlog_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deal_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "notes" TEXT,
    "follow_up_date" DATETIME,
    "owner" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" DATETIME,
    CONSTRAINT "backlog_items_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "deal_activities" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deal_id" TEXT NOT NULL,
    "action_type" TEXT NOT NULL,
    "field_name" TEXT,
    "old_value" TEXT,
    "new_value" TEXT,
    "actor" TEXT NOT NULL DEFAULT 'system',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "deal_activities_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "stage_history" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deal_id" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "entered_at" DATETIME NOT NULL,
    "exited_at" DATETIME,
    CONSTRAINT "stage_history_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sync_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "direction" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "rows_affected" INTEGER NOT NULL DEFAULT 0,
    "conflicts_count" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "started_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" DATETIME
);

-- CreateTable
CREATE TABLE "notification_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email_enabled" BOOLEAN NOT NULL DEFAULT true,
    "email_recipients" TEXT,
    "whatsapp_enabled" BOOLEAN NOT NULL DEFAULT false,
    "whatsapp_number" TEXT,
    "summary_time" TEXT NOT NULL DEFAULT '08:00',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "summary_depth" TEXT NOT NULL DEFAULT 'standard',
    "supplier_stuck_threshold_days" INTEGER NOT NULL DEFAULT 7,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "excel_connections" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "workbook_url" TEXT,
    "worksheet_name" TEXT NOT NULL DEFAULT 'Sheet1',
    "column_mapping" JSONB,
    "access_token_encrypted" TEXT,
    "refresh_token_encrypted" TEXT,
    "token_expires_at" DATETIME,
    "last_sync_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "saved_views" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "filters" JSONB NOT NULL,
    "sort" JSONB NOT NULL,
    "columns" JSONB NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "notification_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "channel" TEXT,
    "status" TEXT NOT NULL,
    "error_message" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "deals_company_name_idx" ON "deals"("company_name");

-- CreateIndex
CREATE INDEX "deals_progress_idx" ON "deals"("progress");

-- CreateIndex
CREATE INDEX "deals_status_idx" ON "deals"("status");

-- CreateIndex
CREATE INDEX "deals_delivery_end_idx" ON "deals"("delivery_end");

-- CreateIndex
CREATE INDEX "deals_is_backlogged_idx" ON "deals"("is_backlogged");

-- CreateIndex
CREATE INDEX "deals_excel_row_id_idx" ON "deals"("excel_row_id");

-- CreateIndex
CREATE INDEX "deal_line_items_deal_id_idx" ON "deal_line_items"("deal_id");

-- CreateIndex
CREATE INDEX "supplier_pipeline_items_deal_id_idx" ON "supplier_pipeline_items"("deal_id");

-- CreateIndex
CREATE INDEX "supplier_pipeline_items_status_idx" ON "supplier_pipeline_items"("status");

-- CreateIndex
CREATE INDEX "supplier_pipeline_items_supplier_name_idx" ON "supplier_pipeline_items"("supplier_name");

-- CreateIndex
CREATE UNIQUE INDEX "backlog_items_deal_id_key" ON "backlog_items"("deal_id");

-- CreateIndex
CREATE INDEX "backlog_items_priority_idx" ON "backlog_items"("priority");

-- CreateIndex
CREATE INDEX "backlog_items_follow_up_date_idx" ON "backlog_items"("follow_up_date");

-- CreateIndex
CREATE INDEX "deal_activities_deal_id_idx" ON "deal_activities"("deal_id");

-- CreateIndex
CREATE INDEX "deal_activities_created_at_idx" ON "deal_activities"("created_at");

-- CreateIndex
CREATE INDEX "stage_history_deal_id_idx" ON "stage_history"("deal_id");

-- CreateIndex
CREATE INDEX "notification_logs_type_date_idx" ON "notification_logs"("type", "date");
