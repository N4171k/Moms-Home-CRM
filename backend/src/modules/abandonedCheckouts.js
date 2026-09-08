// backend/src/modules/abandonedCheckouts.js
//
// TASK 6 — Website Abandoned Checkouts Tracker.
// Pure function: (rows, config, refDate) => result.

const { weightedScore } = require("../utils/scoring");
const { parseDate, minutesBetween } = require("../utils/dateMath");
const { toCsv } = require("../utils/toCsv");

const REQ = ["checkout id", "customer name", "email", "phone", "cart value (inr)", "number of items", "checkout started at", "last activity at", "customer type", "historic order count", "historic ltv (inr)", "checkout recovered"];

const num = (v) => {
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
  return Number.isNaN(n) ? 0 : n;
};
const clean = (v) => String(v == null ? "" : v).trim();

function abandonedCheckouts(rows, config, refDate = new Date()) {
  if (!rows.length) {
    return { priorityList: [], otherList: [], csv: "", summary: { highValueCount: 0, goodCustomerCount: 0, priorityCount: 0 } };
  }

  const recoveredVal = config.abandoned.recoveredValue || "Yes";
  const requireBoth = !!config.abandoned.requireBoth;

  // Exclude already-recovered checkouts.
  const open = rows.filter((r) => clean(r["checkout recovered"]) !== clean(recoveredVal));

  const maxCartValue = Math.max(1, ...open.map((r) => num(r["cart value (inr)"])));
  // Recency: minutes since last activity, capped at a reference so score not dominated by outliers.
  const recencyRefMinutes = 720; // 12h reference — value-driven recency normalisation
  const recencyRef = config.abandoned.recencyRefMinutes || recencyRefMinutes;

  const enrich = (r) => {
    const cartValue = num(r["cart value (inr)"]);
    const lastActivity = parseDate(r["last activity at"] || r["checkout started at"]);
    const minutesSince = lastActivity ? Math.max(0, minutesBetween(lastActivity, refDate)) : 0;
    const customerType = clean(r["customer type"]);
    const historicOrders = num(r["historic order count"]);
    const historicLtv = num(r["historic ltv (inr)"]);

    const isHighValue = cartValue >= config.abandoned.highValueThreshold;
    const isReturningCustomer = customerType === "Returning";
    const isGoodCustomer =
      (isReturningCustomer && historicOrders >= config.abandoned.goodCustomerMinOrders) ||
      historicLtv >= config.abandoned.goodCustomerMinLTV;

    const flagged =
      requireBoth ? (isHighValue && isGoodCustomer) : (isHighValue || isGoodCustomer);

    const flaggedReasons = [];
    if (isHighValue) flaggedReasons.push("High Value");
    if (isGoodCustomer) flaggedReasons.push("Good Customer");

    const recency = { value: minutesSince, weight: config.abandoned.recencyWeight, max: recencyRef };
    const valueComp = { value: cartValue, weight: config.abandoned.valueWeight, max: maxCartValue };

    // recency is more urgent when smaller -> reciprocal term.
    const urgencyScore = weightedScore({
      components: [valueComp],
      reciprocal: recency,
    });

    return {
      checkoutId: clean(r["checkout id"]),
      customer: clean(r["customer name"]) || clean(r["email"]) || clean(r["phone"]),
      phone: clean(r["phone"]),
      email: clean(r["email"]),
      cartValue,
      items: num(r["number of items"]),
      customerType,
      historicOrders,
      historicLtv: +historicLtv.toFixed(2),
      minutesSinceLastActivity: minutesSince,
      urgencyScore,
      flagged,
      flaggedReasons: flaggedReasons.join(" / "),
    };
  };

  const rows2 = open.map(enrich);
  const priorityList = rows2
    .filter((r) => r.flagged)
    .sort((a, b) => b.urgencyScore - a.urgencyScore);
  const otherList = rows2
    .filter((r) => !r.flagged)
    .sort((a, b) => b.urgencyScore - a.urgencyScore);

  const csv = toCsv(
    [...priorityList, ...otherList].map((r) => ({ priority: r.flagged ? "Yes" : "No", ...r })),
    ["priority", "checkoutId", "customer", "phone", "email", "cartValue", "items", "customerType", "historicOrders", "historicLtv", "minutesSinceLastActivity", "urgencyScore", "flaggedReasons"]
  );

  return {
    summary: {
      highValueCount: rows2.filter((r) => r.flaggedReasons.includes("High Value")).length,
      goodCustomerCount: rows2.filter((r) => r.flaggedReasons.includes("Good Customer")).length,
      priorityCount: priorityList.length,
      totalOpen: open.length,
    },
    priorityList,
    otherList,
    csv,
  };
}

module.exports = { abandonedCheckouts, REQ };