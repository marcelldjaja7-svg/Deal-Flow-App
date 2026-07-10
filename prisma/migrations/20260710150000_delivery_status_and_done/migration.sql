-- v1.4.1: 3-value delivery status + done progress

-- Remap delivery status values before enum change
UPDATE deals SET customer_delivery_status = 'to_be_delivered'
WHERE customer_delivery_status IN ('waiting_for_warehouse', 'on_delivery');

-- SQLite: recreate deals table is not needed; Prisma stores enums as TEXT
-- New values preparing_item, to_be_delivered, delivered, done are valid strings
