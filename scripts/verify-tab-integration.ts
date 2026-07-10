/**
 * Lightweight acceptance checks for tab integration rules.
 * Run: npm run verify:integration
 */
import { isSupplierAtRisk } from "../lib/deliveries/risk";
import { deriveProcurementState } from "../lib/deals/procurement";

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(`FAIL: ${message}`);
  console.log(`OK: ${message}`);
}

// §4.3 procurement rollup
assert(
  deriveProcurementState([{ status: "delivered" }, { status: "delivered" }]) ===
    "complete",
  "all suppliers delivered => procurement complete",
);
assert(
  deriveProcurementState([{ status: "po_issued" }]) === "in_progress",
  "po_issued => procurement in progress",
);
assert(deriveProcurementState([]) === "none", "no suppliers => none");

// §4.4 supplier delivery risk
const dealEnd = new Date("2026-08-01");
const stuckCutoff = new Date("2026-07-01");
assert(
  isSupplierAtRisk(
    {
      status: "on_delivery",
      expectedDeliveryDate: new Date("2026-09-01"),
      updatedAt: new Date("2026-07-10"),
    },
    dealEnd,
    stuckCutoff,
  ),
  "supplier ETA after deal deliveryEnd => at risk",
);
assert(
  !isSupplierAtRisk(
    {
      status: "delivered",
      expectedDeliveryDate: new Date("2026-09-01"),
      updatedAt: new Date("2026-06-01"),
    },
    dealEnd,
    stuckCutoff,
  ),
  "delivered supplier => not at risk",
);

console.log("\nAll tab integration checks passed.");
