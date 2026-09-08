// backend/src/modules/cancellationAudit.js
//
// TASK 4 — Cross-Checking Order Cancellations.
// Pure function: (rows, config) => result.

const { toCsv } = require("../utils/toCsv");

const REQ = ["order status", "cancellation reason", "order id", "order value (inr)"];

const clean = (v) => String(v == null ? "" : v).trim();
const num = (v) => {
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
  return Number.isNaN(n) ? 0 : n;
};

// Configurable alert-band evaluation: returns the severity for a share given the
// alertBands array, or "" when no band is met.
function severityFor(pct, alertBands) {
  let severity = "";
  for (const band of alertBands) {
    if (pct >= band.minPct && band.severity) {
      if (severity === "") severity = band.severity;
    }
  }
  return severity;
}

function cancellationAudit(rows, config) {
  const totalOrders = rows.length;
  const cancelled = rows.filter((r) => {
    const s = clean(r["order status"]);
    return s === "Cancelled" || s === "Refunded";
  });
  const cancelledCount = cancelled.length;
  const overallRate = totalOrders ? +((cancelledCount / totalOrders) * 100).toFixed(2) : 0;

  const reasonMap = new Map();
  for (const r of cancelled) {
    const reason = clean(r["cancellation reason"]) || "Unspecified";
    const cur = reasonMap.get(reason) || { count: 0, totalValue: 0 };
    cur.count += 1;
    cur.totalValue += num(r["order value (inr)"]);
    reasonMap.set(reason, cur);
  }

  const categoryMap = config.cancellations.reasonCategoryMap || {};
  const alertBands = config.cancellations.alertBands || [];
  const fallbackCategory = categoryMap.defaultCategory || "Other";

  const reasonBreakdown = [...reasonMap.entries()]
    .map(([reason, cur]) => {
      const pct = cancelledCount ? +((cur.count / cancelledCount) * 100).toFixed(2) : 0;
      return {
        reason,
        count: cur.count,
        percentageOfCancelled: pct,
        totalValue: +cur.totalValue.toFixed(2),
        category: categoryMap[reason] !== undefined ? categoryMap[reason] : fallbackCategory,
        alertSeverity: severityFor(pct, alertBands) || "",
      };
    })
    .sort((a, b) => b.count - a.count);

  const alerts = reasonBreakdown
    .filter((r) => r.alertSeverity !== "")
    .map((r) => ({ reason: r.reason, percentage: r.percentageOfCancelled, thresholdBreached: r.alertSeverity }));

  const csv = toCsv(reasonBreakdown, ["reason", "count", "percentageOfCancelled", "totalValue", "category", "alertSeverity"]);

  return {
    summary: { totalOrders, cancelledCount, overallRate },
    reasonBreakdown,
    alerts,
    csv,
  };
}

module.exports = { cancellationAudit, REQ };