// backend/src/modules/powerUsers.js
//
// TASK 5 — Retention Marketing — Power Users.
// Pure function: (rows, config, refDate) => result.
// The segment rule list itself lives in config.powerUsers.segments (data, not code).

const { customerKey } = require("../utils/customerKey");
const { parseDate, daysBetween, withinMonths } = require("../utils/dateMath");
const { toCsv } = require("../utils/toCsv");

const REQ = ["order id", "customer name", "customer email", "customer phone", "order date", "order value (inr)", "order status"];

const num = (v) => {
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
  return Number.isNaN(n) ? 0 : n;
};
const clean = (v) => String(v == null ? "" : v).trim();

function powerUsers(rows, config, refDate = new Date()) {
  if (!rows.length) {
    return { rankedCustomers: [], segmentCounts: {}, csv: "" };
  }

  const windowMonths = config.powerUsers.windowMonths;
  const segments = config.powerUsers.segments || [];
  const fallback = config.powerUsers.fallbackSegment || "Active";
  const segmentActionMap = config.powerUsers.segmentActionMap || {};

  // Aggregate per-customer
  const agg = new Map();
  for (const r of rows) {
    const orderDate = parseDate(r["order date"]);
    if (!withinMonths(orderDate, refDate, windowMonths)) continue;

    const key = customerKey(r, [
      { field: "customer email", type: "email" },
      { field: "customer phone", type: "phone" },
      { field: "customer name", type: "raw" },
    ]);
    if (!key) continue;

    const status = clean(r["order status"]);
    const value = num(r["order value (inr)"]);
    const cur = agg.get(key) || {
      totalOrders: 0,
      ltv: 0,
      lastOrderDate: null,
      email: clean(r["customer email"]),
      phone: clean(r["customer phone"]),
      name: clean(r["customer name"]),
    };
    cur.totalOrders += 1;
    // Refunded counts toward order count but (by default) is configurable for LTV.
    if (!(status === "Cancelled") && status !== "Refunded") {
      cur.ltv += value;
    }
    if (status !== "Cancelled") {
      // Include refunded order value (transparency); LTV excludes it per default.
      // Keep separate: add gross value for reference later if needed.
    }
    if (!cur.lastOrderDate || orderDate > cur.lastOrderDate) cur.lastOrderDate = orderDate;
    agg.set(key, cur);
  }

  const rankedCustomers = [...agg.values()].map((c) => {
    const aov = c.totalOrders ? +(c.ltv / c.totalOrders).toFixed(2) : 0;
    const daysSinceLastOrder = c.lastOrderDate ? Number(daysBetween(c.lastOrderDate, refDate)) : null;

    const m = {
      totalOrders: c.totalOrders,
      ltv: +c.ltv.toFixed(2),
      aov,
      daysSinceLastOrder,
    };

    // Evaluate configurable segment rules in priority order.
    let segment = fallback;
    for (const seg of segments) {
      if (typeof seg.match === "function" && seg.match(m, config.powerUsers)) {
        segment = seg.name;
        break;
      }
    }

    return {
      customer: c.name || c.email || c.phone || c.key || "",
      email: c.email,
      phone: c.phone,
      totalOrders: c.totalOrders,
      ltv: +c.ltv.toFixed(2),
      aov,
      daysSinceLastOrder: daysSinceLastOrder == null ? "" : daysSinceLastOrder,
      segment,
      suggestedAction: segmentActionMap[segment] || "",
    };
  });

  // Sort by LTV descending by default.
  rankedCustomers.sort((a, b) => b.ltv - a.ltv);

  // Segment counts (top-segment distribution).
  const segmentCounts = {};
  for (const c of rankedCustomers) {
    segmentCounts[c.segment] = (segmentCounts[c.segment] || 0) + 1;
  }

  const csv = toCsv(rankedCustomers, ["customer", "email", "phone", "totalOrders", "ltv", "aov", "daysSinceLastOrder", "segment", "suggestedAction"]);

  return { rankedCustomers, segmentCounts, csv };
}

module.exports = { powerUsers, REQ };