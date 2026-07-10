/**
 * Lightweight acceptance checks for deal workflow rules.
 * Run: npm run verify:integration
 */
import { calculateEtaDays, formatEtaLabel } from "../lib/deals/delivery-status";
import { DEAL_PROGRESS_LABELS } from "../lib/deals/constants";
import { canMarkDealFinished } from "../lib/deals/finish-utils";

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(`FAIL: ${message}`);
  console.log(`OK: ${message}`);
}

assert(Object.keys(DEAL_PROGRESS_LABELS).length === 5, "deal progress has 5 stages");

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 3);
const eta = calculateEtaDays(tomorrow);
assert(eta === 3, "ETA calculates days from today");

assert(formatEtaLabel(-2) === "2d overdue", "overdue ETA label");
assert(formatEtaLabel(0) === "Today", "today ETA label");

const past = new Date();
past.setDate(past.getDate() - 10);
const future = new Date();
future.setDate(future.getDate() + 5);
assert(canMarkDealFinished(past, future), "can mark finished when delivery after PO");
assert(!canMarkDealFinished(future, past), "cannot mark finished when delivery before PO");

console.log("\nAll workflow checks passed.");
