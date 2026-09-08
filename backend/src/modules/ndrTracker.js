// backend/src/modules/ndrTracker.js
//
// TASK 2 — NDR Sheet (Non-Delivery Report Tracker).
// Pure function: (rows, config, refDate) => result.

const { weightedScore } = require("../utils/scoring");
const { parseDate, daysBetween } = require("../utils/dateMath");
const { toCsv } = require("../utils/toCsv");

const REQ = ["current status", "ndr reason", "delivery attempts", "order value (inr)", "awb number", "order id", "customer name", "phone", "city", "last update date"];

const num = (v) => {
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
  return Number.isNaN(n) ? 0 : n;
};
const clean = (v) => String(v == null ? "" : v).trim();

function ndrTracker(rows, config, refDate = new Date()) {
  if (!rows.length) {
    return { groupedByReason: [], callList: [], csv: "", reasons: [] };
  }

  const ndrRows = rows.filter((r) => clean(r["current status"]) === "NDR");

  // Optional recency filter based on config.ndr.suggestedDateTimeWindow
  let filtered = ndrRows;
  const window = config.ndr.suggestedDateTimeWindow || "all";
  if (window !== "all") {
    filtered = ndrRows.filter((r) => {
      const d = parseDate(r["last update date"]);
      if (!d) return true; // no date -> include (can't rule out)
      const diff = daysBetween(d, refDate);
      if (window === "today") return diff === 0;
      if (window === "this_week") return diff >= 0 && diff <= 6;
      return true;
    });
  }

  const maxOrderValue = config.ndr.maxOrderValueRef || 10000;
  const maxAttempts = Math.max(1, ...filtered.map((r) => num(r["delivery attempts"])));

  const enrich = (r) => {
    const attempts = num(r["delivery attempts"]);
    const value = num(r["order value (inr)"]);
    const score = weightedScore({
      components: [
        { value: attempts, weight: config.ndr.attemptWeight, max: maxAttempts },
        { value: value, weight: config.ndr.valueWeight, max: maxOrderValue },
      ],
    });
    const reason = clean(r["ndr reason"]) || "Unspecified";
    const actionMap = config.ndr.reasonActionMap || {};
    const suggestedAction = (actionMap[reason] !== undefined && reason !== "") ? actionMap[reason] : (actionMap.defaultAction || "Call customer to confirm delivery details");
    return {
      awb: clean(r["awb number"]),
      orderId: clean(r["order id"]),
      customer: clean(r["customer name"]),
      phone: clean(r["phone"]),
      city: clean(r["city"]),
      attempts,
      orderValue: value,
      priorityScore: score,
      reason,
      suggestedAction,
      lastUpdateDate: clean(r["last update date"]),
    };
  };

  const enriched = filtered.map(enrich);

  // Group by reason
  const reasonMap = new Map();
  for (const row of enriched) {
    if (!reasonMap.has(row.reason)) reasonMap.set(row.reason, []);
    reasonMap.get(row.reason).push(row);
  }
  const groupedByReason = [...reasonMap.entries()]
    .map(([reason, list]) => ({
      reason,
      count: list.length,
      shipments: list.slice().sort((a, b) => b.priorityScore - a.priorityScore),
    }))
    .sort((a, b) => b.count - a.count);

  const callList = enriched.slice().sort((a, b) => b.priorityScore - a.priorityScore);

  const csv = toCsv(callList, ["awb", "orderId", "customer", "phone", "city", "attempts", "orderValue", "priorityScore", "reason", "suggestedAction", "lastUpdateDate"]);

  return {
    groupedByReason,
    callList,
    reasons: groupedByReason.map((g) => g.reason),
    csv,
  };
}

module.exports = { ndrTracker, REQ };
