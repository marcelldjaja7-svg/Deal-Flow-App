# Tab Integration — Deals · Backlog · Supplier

Cross-tab consistency guide for the deal aggregate and its tab projections. See also [DATA_MODEL.md](./DATA_MODEL.md) and [PRODUCT_REQUIREMENTS.md](./PRODUCT_REQUIREMENTS.md) §7.6.

**Cursor rule:** `.cursor/rules/tab-integration.mdc` (globs: deal/backlog/supplier/delivery paths).

---

## 1. Principle

Backlog and Supplier **annotate** the deal; they do not own commercial fields (`dealTotal`, customer PO, line items). Tabs join by `dealId`, never by company name.

```mermaid
flowchart TB
  subgraph dealAggregate [Deal aggregate]
    Deal
    LineItems[DealLineItem]
    BacklogItem
    SupplierItems[SupplierPipelineItem]
  end
  subgraph tabs [Tab projections]
    DealsTab[Deals]
    BacklogTab[Backlog]
    SupplierTab[Supplier]
    DeliveriesTab[Deliveries]
  end
  Deal --> DealsTab
  Deal --> DeliveriesTab
  BacklogItem --> BacklogTab
  SupplierItems --> SupplierTab
```

---

## 2. Progress-only workflow

| Topic | Rule |
|-------|------|
| **No `Deal.status`** | Workflow uses `progress` only: `inquiry` → `quote` → `order_received` → `on_delivery` → `delivered` / `lost` |
| **Open / won / closed** | Use `ACTIVE_PIPELINE_PROGRESS`, `WON_DEAL_PROGRESS`, `CLOSED_DEAL_PROGRESS` in `lib/deals/constants.ts` |
| **Deliveries gate** | `DELIVERY_REQUIRED_PROGRESS` = `order_received`, `on_delivery`, `delivered` |

**Status:** Implemented (PR #9 + this integration pass).

---

## 3. Backlog consistency (§2.2, §4.5)

| Item | Status |
|------|--------|
| Single write path `upsertBacklogForDeal` in `lib/backlog/service.ts` | **Done** |
| Excel import uses backlog service (not direct `isBacklogged`) | **Done** |
| Re-entry resets `createdAt` for days-in-backlog | **Done** |
| `assertBacklogConsistency(dealId)` after mutations | **Done** |
| `isBacklogged` only written in backlog service (seed excepted) | **Done** |
| Auto-suggest promote when supplier advances past `waiting_quote` and backlog reason is `waiting_quote` | **Done** (API flag + UI prompt) |
| Deal detail shows backlog reason/priority/follow-up + Promote | **Done** |
| Move to backlog hides deal from deals list (`includeBacklogged=false`) | **Done** (existing list filter) |

---

## 4. Supplier ↔ Deal ↔ Deliveries (§2.3, §2.4, §4.3, §4.4)

| Item | Status |
|------|--------|
| Customer PO vs supplier PO separation in `serializeDeal` | **Done** — `poNumber` = customer only; `supplierPoNumbers[]` separate |
| `deriveProcurementState` on `DealDetail` | **Done** — `lib/deals/procurement.ts` |
| Delivery risk includes supplier ETA vs `deliveryEnd` and stuck threshold | **Done** — `lib/deliveries/risk.ts` |
| `deleteDeal` blocks when `po_issued`+ supplier items exist | **Done** |
| `lineItemId` validated on supplier create/update | **Done** |
| No mutation of `po_issued`+ supplier allocation fields | **Done** — API error |
| Warnings on line-item edit when issued suppliers exist | **Done** |
| Excel pipeline import sets `supplierMasterId` | **Done** |
| Suggest `progress → on_delivery` when first supplier hits `on_delivery` | **Done** (API flag + UI confirm) |

---

## 5. Atomic `dealTotal` (§2.6)

`recalculateDealTotal` runs **inside** the same `$transaction` as line-item create/update/delete (`applyDealTotalInTransaction` in `lib/deals/detail-service.ts`).

**Status:** Done.

---

## 6. Implementation rules (for agents)

1. Never set `Deal.isBacklogged` outside `lib/backlog/service.ts`.
2. Never fall back customer `poNumber` from supplier POs in serialization.
3. Never silently change `progress` on supplier status change — suggest only.
4. Never delete deals with issued supplier POs without explicit product decision to cascade.
5. Recompute `dealTotal` inside line-item transactions.
6. Cross-tab reads use `dealId` joins.

---

## 7. Acceptance checks

Run: `npm run verify:integration`

| Check | Verification |
|-------|--------------|
| Deal at `order_received`+ with `deliveryEnd` on Deliveries | Manual / deliveries API |
| Backlog move hides from Deals; promote reverses | Deal list `includeBacklogged=false` |
| Line item edit updates `dealTotal` atomically | Transaction in detail-service |
| All suppliers `delivered` → `procurementState: complete` | `verify-tab-integration.ts` |
| Supplier ETA > `deliveryEnd` → delivery risk | `verify-tab-integration.ts` |
| Delete deal with `po_issued` supplier → blocked | API returns 400 |
| Customer PO never from supplier PO | `serializeDeal.poNumber` source |
| Cross-tab lookups use `dealId` | Schema + service audit |

---

## 8. Operations tabs — redundancy map

| Redundancy (before) | Resolution |
|---------------------|------------|
| Supplier status counts duplicated on Dashboard + Supplier Pipeline | Shared `getSupplierStatusCounts()` in `lib/operations/shared.ts` |
| Stuck-supplier threshold hardcoded in 4 services | Single `getStuckCutoffDate()` + `DEFAULT_SUPPLIER_STUCK_DAYS` |
| Upcoming deliveries queried separately on Dashboard vs Deliveries tab | Dashboard uses `listUpcomingDeliveries(14)` |
| Nav delivery badge used separate count queries | Badge uses same delivery window summary |
| Operations tabs showed isolated columns (no deal progress on suppliers, no suppliers on backlog) | Cross-dataset columns + `OperationsCrossNav` on all three pages |
| Backlogged deals could appear on Deliveries | Deliveries list excludes `isBacklogged` deals |

Each Operations tab is a **filtered projection** of the deal aggregate; enriched columns link back to Deals, Backlog, Supplier Pipeline, and Deliveries via `dealId` and cross-nav.

---

## 9. Deferred (out of scope)

- SQLite DB trigger for `isBacklogged` (app invariant sufficient for v1)
- Full supplier status FSM + auto-date capture
- Bulk move-to-backlog from deals list
- Edit backlog row API (reason/priority without promote/remove)
