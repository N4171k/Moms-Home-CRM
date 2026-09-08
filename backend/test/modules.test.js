// backend/test/modules.test.js
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const { buildEffectiveConfig } = require("../src/config/mergeConfig");
const { parseCsv } = require("../src/parsers/csvParser");

const rtoSummary = require("../src/modules/rtoSummary");
const ndrTracker = require("../src/modules/ndrTracker");
const returnsAnalysis = require("../src/modules/returnsAnalysis");
const cancellationAudit = require("../src/modules/cancellationAudit");
const powerUsers = require("../src/modules/powerUsers");
const abandonedCheckouts = require("../src/modules/abandonedCheckouts");

const SAMPLE = path.join(__dirname, "..", "sample-data");

function loadRows(file) {
  const data = fs.readFileSync(path.join(SAMPLE, file));
  return parseCsv(data).rows;
}

const REF = new Date("2026-09-07");

test("Task 1 — RTO summary produces correct counts for sample file", () => {
  const rows = loadRows("delhivery_shipments_raw.csv");
  const cfg = buildEffectiveConfig({});
  const res = rtoSummary.rtoSummary(rows, cfg);

  // Hand count: 32 shipments total; RTO rows are ORD10002,10005,10009,10011,10015,10016,10020,10025,10026,10029,10031 = 11
  assert.strictEqual(res.summary.totalShipments, 32);
  assert.strictEqual(res.summary.rtoCount, 11);
  assert.strictEqual(res.summary.rtoPercentage, 34.38);

  // RTO by reason: "Incorrect/incomplete address" appears ORD10002,10009,10015,10026 = 4
  const top = res.reasonBreakdown[0];
  assert.strictEqual(top.reason, "Incorrect/incomplete address");
  assert.strictEqual(top.count, 4);

  // High value flag threshold 2000: ORD10016 (7999), ORD10026 (6499) etc.
  const hv = res.flaggedHighValue;
  assert.ok(hv.length >= 5);
  // All flagged are above threshold
  assert.ok(hv.every((h) => h.orderValue > 2000));
  assert.strictEqual(hv[0].orderValue, 7999); // highest value flagged

  // State breakdown includes Rajasthan for ORD10005 & ORD10025
  const rajasthan = res.geoBreakdown.state.find((s) => s.name === "Rajasthan");
  assert.strictEqual(rajasthan.count, 2);

  // Bonus: repeat RTO customer - Rahul Sharma (ORD10001 delivered + ORD10029 RTO) has 1 RTO.
  // highRiskCustomers require >= 2; no customer in sample has 2 RTOs → empty is valid.
  assert.ok(Array.isArray(res.highRiskCustomers));
});

test("Task 2 — NDR tracker groups by reason and scores priority", () => {
  const rows = loadRows("delhivery_shipments_raw.csv");
  const cfg = buildEffectiveConfig({});
  const res = ndrTracker.ndrTracker(rows, cfg, REF);

  // NDR rows: ORD10003,10007,10012,10017,10021,10022,10027 = 7
  assert.strictEqual(res.callList.length, 7);

  // Reasons present: "Address incomplete/incorrect", "Phone unreachable",
  // "Customer not available", "COD amount not ready"
  const reasons = new Set(res.callList.map((r) => r.reason));
  assert.ok(reasons.has("Address incomplete/incorrect"));
  assert.ok(reasons.has("Phone unreachable"));
  assert.ok(reasons.has("Customer not available"));
  assert.ok(reasons.has("COD amount not ready"));

  // Call list sorted by priorityScore descending
  for (let i = 1; i < res.callList.length; i++) {
    assert.ok(res.callList[i - 1].priorityScore >= res.callList[i].priorityScore);
  }

  // Suggested action dictionary applied
  const addr = res.callList.find((r) => r.reason === "Address incomplete/incorrect");
  assert.ok(addr.suggestedAction.length > 0);
});

test("Task 3 — Returns analysis: base/return math and anomaly flag", () => {
  const rows = loadRows("delhivery_shipments_raw.csv");
  const cfg = buildEffectiveConfig({});
  const res = returnsAnalysis.returnsAnalysis(rows, cfg);

  // Base = Delivered + Returned rows.
  // Delivered: ORD10001,10004,10006,10010,10014,10018,10023,10028,10032 = 9
  // Returned: ORD10008,10013,10019,10024,10030 = 5 → baseCount 14, returnCount 5, rate 35.71%
  assert.strictEqual(res.summary.baseCount, 14);
  assert.strictEqual(res.summary.returnCount, 5);
  assert.strictEqual(res.summary.overallReturnRate, 35.71);

  // Reason breakdown includes "Wrong size" (ORD10008, ORD10024) = 2
  const wrongSize = res.reasonBreakdown.find((r) => r.reason === "Wrong size");
  assert.strictEqual(wrongSize.count, 2);

  // City breakdown exists
  assert.ok(res.cityBreakdown.length > 0);

  // Recommendation string present
  assert.ok(res.recommendation.length > 0);
});

test("Task 4 — Cancellation audit: rate, reason breakdown, alerts and categories", () => {
  const rows = loadRows("shopify_orders_raw.csv");
  const cfg = buildEffectiveConfig({});
  const res = cancellationAudit.cancellationAudit(rows, cfg);

  // 40 orders; cancelled/refunded count:
  // Cancelled: ORD-C004, C006, C007, C009, C011, C012, C014, C015, C017, C018,
  // C019, C022, C023, C025, C026, C028, C032, C036, C037, C040 = 20
  assert.strictEqual(res.summary.totalOrders, 40);
  assert.strictEqual(res.summary.cancelledCount, 20);
  assert.strictEqual(res.summary.overallRate, 50);

  // Reason breakdown: "Payment failed" appears 8 times (C004,C007,C014,C018,C023,C026,C032) = wait recount
  // C004,C007,C014,C018,C023,C026,C032 = 7
  const paymentFailed = res.reasonBreakdown.find((r) => r.reason === "Payment failed");
  assert.strictEqual(paymentFailed.count, 7);
  assert.strictEqual(paymentFailed.category, "Payment");
  // 7/20 = 35% ≥ 20 → severity high
  assert.strictEqual(paymentFailed.alertSeverity, "high");

  // "Out of stock - cancelled by ops" = C006,C017,C037 = 3 → 15% → watch
  const stock = res.reasonBreakdown.find((r) => r.reason === "Out of stock - cancelled by ops");
  assert.strictEqual(stock.alertSeverity, "watch");
  assert.strictEqual(stock.category, "Stock");

  // Alerts non-empty
  assert.ok(res.alerts.length >= 2);
});

test("Task 5 — Power users: segment logic with config rules", () => {
  const rows = loadRows("shopify_orders_raw.csv");
  const cfg = buildEffectiveConfig({});
  const res = powerUsers.powerUsers(rows, cfg, REF);

  // Rohan Malhotra: orders C002, C031 = 2 orders -> New Repeat Buyer (2 orders, < 60 days since)
  const rohan = res.rankedCustomers.find((c) => c.email === "rohan.m@gmail.com");
  assert.strictEqual(rohan.segment, "New Repeat Buyer");
  assert.strictEqual(rohan.totalOrders, 2);

  // Divya Verma: C001, C035 = 2 orders, LTV 2499+4299=6798 -> New Repeat Buyer
  const divya = res.rankedCustomers.find((c) => c.email === "divya.verma@gmail.com");
  assert.strictEqual(divya.segment, "New Repeat Buyer");

  // Sara Khan: C005, C039 = 2 orders -> New Repeat Buyer
  const sara = res.rankedCustomers.find((c) => c.email === "sara.khan@gmail.com");
  assert.strictEqual(sara.segment, "New Repeat Buyer");

  // segmentCounts sums to rankedCustomers length
  const total = Object.values(res.segmentCounts).reduce((a, b) => a + b, 0);
  assert.strictEqual(total, res.rankedCustomers.length);

  // suggestedAction present
  assert.ok(rohan.suggestedAction.length > 0);
});

test("Task 6 — Abandoned checkouts: priority, urgency, and recovery exclusion", () => {
  const rows = loadRows("gokwik_abandoned_checkouts_raw.csv");
  const cfg = buildEffectiveConfig({});
  // Use a reference date slightly after the sample data so recency is stable.
  const ref = new Date("2026-09-07 10:00:00");
  const res = abandonedCheckouts.abandonedCheckouts(rows, cfg, ref);

  // Total 20 rows. Recovered = Yes: GK-90009, GK-90016 → excluded → open = 18.
  assert.strictEqual(res.summary.totalOpen, 18);

  // Priority = high-value (>=3000) OR good-customer.
  // Good customer: Returning with >=1 historic order OR historicLTV >= 5000.
  const all = [...res.priorityList, ...res.otherList];
  assert.strictEqual(all.length, 18);

  // Priority list sorted by urgencyScore descending
  for (let i = 1; i < res.priorityList.length; i++) {
    assert.ok(res.priorityList[i - 1].urgencyScore >= res.priorityList[i].urgencyScore);
  }

  // Every priority row is either high value or good customer
  for (const r of res.priorityList) {
    assert.ok(r.flaggedReasons.length > 0);
  }

  // No recovered rows present
  const ids = new Set(all.map((r) => r.checkoutId));
  assert.ok(!ids.has("GK-90009"));
  assert.ok(!ids.has("GK-90016"));

  // GK-90004 (new, 15999 cart, 0 orders) → high value → priority
  const gk4 = all.find((r) => r.checkoutId === "GK-90004");
  assert.ok(gk4.flagged);
  assert.ok(gk4.flaggedReasons.includes("High Value"));

  // GK-90006 (Returning, 4 orders, cart 6999) → both flags
  const gk6 = all.find((r) => r.checkoutId === "GK-90006");
  assert.ok(gk6.flaggedReasons.includes("High Value"));
  assert.ok(gk6.flaggedReasons.includes("Good Customer"));
});

test("Config override changes module behaviour (no hardcoded data)", () => {
  const rows = loadRows("delhivery_shipments_raw.csv");

  const cfgHigh = buildEffectiveConfig({ rto: { highValueThreshold: 5000 } });
  const resHigh = rtoSummary.rtoSummary(rows, cfgHigh);

  const cfgLow = buildEffectiveConfig({ rto: { highValueThreshold: 3000 } });
  const resLow = rtoSummary.rtoSummary(rows, cfgLow);

  // A lower threshold flags at least as many high-value rows.
  assert.ok(resLow.flaggedHighValue.length >= resHigh.flaggedHighValue.length);
  assert.ok(resLow.flaggedHighValue.length > resHigh.flaggedHighValue.length);
});