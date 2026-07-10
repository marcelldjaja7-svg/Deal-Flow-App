# Tab Integration — Deals · Supplier Pipeline · Deliveries

Cross-tab consistency guide for the deal aggregate and its tab projections. See also [DATA_MODEL.md](./DATA_MODEL.md) and [PRODUCT_REQUIREMENTS.md](./PRODUCT_REQUIREMENTS.md).

**Cursor rule:** `.cursor/rules/tab-integration.mdc` (globs: deal/supplier/delivery paths).

---

## 1. Principle

Supplier allocations and delivery fields **annotate** the deal; they do not own commercial fields (`dealTotal`, customer PO, line items). Tabs join by `dealId`, never by company name.

```mermaid
flowchart TB
  subgraph dealAggregate [Deal aggregate]
    Deal
    LineItems[DealLineItem]
    SupplierItems[SupplierPipelineItem]
    Products[ProductMaster]
  end
  subgraph tabs [Tab projections]
    DealsTab[Deals]
    SupplierTab[Supplier Pipeline]
    DeliveriesTab[Deliveries]
  end
  Deal --> DealsTab
  Deal --> DeliveriesTab
  SupplierItems --> SupplierTab
  LineItems --> Products
  Products --> SupplierTab
```

---

## 2. Progress and delivery workflow

| Topic | Rule |
|-------|------|
| **Deal progress** | `inquiry` → `quote` → `po_received` / `no_response` / `done` |
| **Open / won / closed** | `ACTIVE_PIPELINE_PROGRESS`, `WON_DEAL_PROGRESS` (`po_received`, `done`), `CLOSED_DEAL_PROGRESS` (`no_response`, `done`) in `lib/deals/constants.ts` |
| **Customer delivery** | `customerDeliveryStatus` on PO Received / Done deals: `preparing_item`, `to_be_delivered`, `delivered` |
| **Delivery dates** | `expectedDeliveryDate` required for PO Received; ETA = days from today via `lib/deals/delivery-status.ts` |
| **Mark as Finished** | Deals table toggle: when expected delivery date > PO date, sets `progress: done` and `customerDeliveryStatus: delivered` via `PATCH /api/deals/[id]/finish` |

**Removed in v1.4:** Backlog tab, `BacklogItem`, `isBacklogged`, supplier item status enum, procurement rollup.

---

## 3. Supplier pipeline ↔ Deals ↔ Products

| Item | Implementation |
|------|----------------|
| Deal suppliers | `SupplierPipelineItem`: `supplierName` + `category` only (no line-item link, no status) |
| Pipeline rows | `lib/suppliers/service.ts` — match supplier `category` to line-item `product.category` |
| Unit cost | `ProductMaster.costPrice` (averaged via `unitCostSampleCount`) |
| GPM | `amount - (unitCost × qty)`; GPM % = GPM / amount |
| Customer PO vs supplier PO | `Deal.poNumber` customer only; `supplierPoNumbers[]` from pipeline items |

---

## 4. Deliveries tab

| Item | Rule |
|------|------|
| Source | PO Received deals with `expectedDeliveryDate`, not yet `delivered` |
| Overview KPIs | Row 1: Overdue, Due this week, Due next week, Due this month. Row 2: counts by `customerDeliveryStatus` |
| Fields shown | Company, PIC, location, delivery status, ETA, line items, suppliers |
| Edit location | Deals tab (deliveries is read-only projection) |

---

## 5. Atomic `dealTotal`

`applyDealTotalInTransaction` runs **inside** the same `$transaction` as line-item create/update/delete (`lib/deals/detail-service.ts`).

---

## 6. Shared operations helpers

`lib/operations/shared.ts` — supplier pipeline row counts, active delivery deal counts.

---

## 7. Verification

```bash
npm run verify:integration
```

Checks: 5-stage progress labels, ETA calculation, overdue/today labels.

---

## 8. Redundancy map (Operations tabs)

| Before (v1.3) | After (v1.4) |
|---------------|--------------|
| Backlog + deals progress overlap | Removed backlog; use `no_response` + `lostReason` |
| Supplier status on deal + pipeline | Category-only supplier allocation; progress on deal only |
| Procurement state derived field | Removed; delivery status on deal |
| Deliveries from `deliveryEnd` + supplier risk | Deliveries from `expectedDeliveryDate` + deal fields |

---

## 9. Do not

1. Reintroduce `isBacklogged` or a separate backlog write path.
2. Store supplier procurement status on `SupplierPipelineItem` — use deal `customerDeliveryStatus` for customer-facing delivery.
3. Match supplier pipeline rows by company name — always `dealId`.
4. Mix customer PO and supplier PO in `serializeDeal`.
