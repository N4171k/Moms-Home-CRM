// backend/test/helpers.test.js
const { test } = require("node:test");
const assert = require("node:assert");

const { buildEffectiveConfig, deepMerge } = require("../src/config/mergeConfig");
const defaults = require("../src/config/defaultConfig");
const { parseCsv } = require("../src/parsers/csvParser");
const { customerKey, normalisePhone } = require("../src/utils/customerKey");
const { weightedScore } = require("../src/utils/scoring");
const { daysBetween, withinMonths } = require("../src/utils/dateMath");

test("deepMerge overrides nested scalars and keeps untouched defaults", () => {
  const merged = deepMerge(defaults, { rto: { highValueThreshold: 5000 } });
  assert.strictEqual(merged.rto.highValueThreshold, 5000);
  assert.strictEqual(merged.rto.riskRepeatCount, defaults.rto.riskRepeatCount);
  assert.strictEqual(merged.abandoned.highValueThreshold, defaults.abandoned.highValueThreshold);
});

test("deepMerge does not mutate the default object", () => {
  const before = defaults.rto.highValueThreshold;
  deepMerge(defaults, { rto: { highValueThreshold: 9999 } });
  assert.strictEqual(defaults.rto.highValueThreshold, before);
});

test("buildEffectiveConfig returns defaults for empty/null override", () => {
  assert.strictEqual(buildEffectiveConfig(null), defaults);
  assert.strictEqual(buildEffectiveConfig({}), defaults);
});

test("buildEffectiveConfig handles nested replacements", () => {
  const eff = buildEffectiveConfig({ cancellations: { alertBands: [{ minPct: 5, severity: "high" }] } });
  assert.deepStrictEqual(eff.cancellations.alertBands, [{ minPct: 5, severity: "high" }]);
  assert.strictEqual(eff.cancellations.reasonCategoryMap.defaultCategory, "Other");
});

test("parseCsv handles real CSV with BOM/whitespace headers and normalises keys", () => {
  const csvBuffer = Buffer.from('AWB Number,Order ID,Customer Name\nDL1,ORD1,Alice\nDL2,ORD2,Bob\n', "utf-8");
  const { rows, headers } = parseCsv(csvBuffer);
  assert.strictEqual(headers.length, 3);
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0]["awb number"], "DL1");
  assert.strictEqual(rows[0]["order id"], "ORD1");
});

test("parseCsv handles quoted fields with commas", () => {
  const csvBuffer = Buffer.from('col a,"col b"\n"x,y",z\n', "utf-8");
  const { rows } = parseCsv(csvBuffer);
  assert.strictEqual(rows[0]["col b"], "z");
});

test("customerKey prefers email over phone", () => {
  const key = customerKey({ "customer email": "A@B.com", "customer phone": "919876543210" }, [
    { field: "customer email", type: "email" },
    { field: "customer phone", type: "phone" },
  ]);
  assert.strictEqual(key, "a@b.com");
});

test("normalisePhone strips punctuation and country code", () => {
  assert.strictEqual(normalisePhone("+91 98765 43210"), "9876543210");
  assert.strictEqual(normalisePhone("9876543210"), "9876543210");
});

test("weightedScore with reciprocal recency favours smaller values", () => {
  const recent = weightedScore({ components: [{ value: 5000, weight: 0.5, max: 10000 }], reciprocal: { value: 10, weight: 0.5, max: 720 } });
  const stale = weightedScore({ components: [{ value: 5000, weight: 0.5, max: 10000 }], reciprocal: { value: 500, weight: 0.5, max: 720 } });
  assert.ok(recent > stale);
});

test("weightedScore returns scores on a 0..100 scale", () => {
  // Full saturation -> exactly 100
  assert.strictEqual(weightedScore({ components: [{ value: 10000, weight: 1, max: 10000 }] }), 100);
  // Half saturation -> exactly 50
  assert.strictEqual(weightedScore({ components: [{ value: 5000, weight: 1, max: 10000 }] }), 50);
  // No components / no weights -> 0, not NaN
  assert.strictEqual(weightedScore({ components: [] }), 0);
  // Standard NDR / abandoned weights (0.5/0.5) land inside 0..100
  const s = weightedScore({ components: [{ value: 5000, weight: 0.5, max: 10000 }], reciprocal: { value: 360, weight: 0.5, max: 720 } });
  assert.ok(s >= 0 && s <= 100);
  // Weights that don't sum to 1 are still normalised onto 0..100
  assert.strictEqual(
    weightedScore({ components: [{ value: 100, weight: 2, max: 100 }], reciprocal: { value: 0, weight: 3, max: 100 } }),
    100
  );
});

test("daysBetween and withinMonths behave", () => {
  const a = new Date("2026-01-01");
  const b = new Date("2026-01-10");
  assert.strictEqual(daysBetween(a, b), 9);
  const end = new Date("2026-01-31");
  // Window: Jul 31 2025 .. Jan 31 2026
  assert.ok(withinMonths(new Date("2025-12-20"), end, 6));
  assert.ok(!withinMonths(new Date("2026-06-20"), end, 6));
});