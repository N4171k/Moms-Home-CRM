// backend/src/modules/rtoSummary.js
//
// TASK 1 — RTO Summary, Reasons & Tracking.
// Pure function: (rows, config) => result. No process.env, no DB, no literals.

const { toCsv } = require("../utils/toCsv");

// Normalised column names this module needs (validator checks before running).
const REQ = ["current status", "rto reason", "order value (inr)", "city", "state", "awb number", "order id", "customer name", "phone"];

const num = (v) => {
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
  return Number.isNaN(n) ? 0 : n;
};

const clean = (v) => String(v == null ? "" : v).trim();

function rtoSummary(rows, config) {
  if (!rows.length) {
    return { summary: { totalShipments: 0, rtoCount: 0, rtoPercentage: 0 }, reasonBreakdown: [], geoBreakdown: { state: [], city: [] }, flaggedHighValue: [], highRiskCustomers: [], csv: "" };
  }

  const totalShipments = rows.length;
  const rtoRows = rows.filter((r) => clean(r["current status"]) === "RTO");
  const rtoCount = rtoRows.length;
  const rtoPercentage = totalShipments ? +((rtoCount / totalShipments) * 100).toFixed(2) : 0;

  // RTO reason breakdown
  const reasonMap = new Map();
  for (const r of rtoRows) {
    const reason = clean(r["rto reason"]) || "Unspecified";
    reasonMap.set(reason, (reasonMap.get(reason) || 0) + 1);
  }
  const reasonBreakdown = [...reasonMap.entries()]
    .map(([reason, count]) => ({ reason, count, percentageOfRto: rtoCount ? +((count / rtoCount) * 100).toFixed(2) : 0 }))
    .sort((a, b) => b.count - a.count);

  // Geo breakdown by state and by city
  const makeGeo = (level, getter) => {
    const m = new Map();
    for (const r of rtoRows) {
      const name = clean(getter(r)) || "Unknown";
      const val = num(r["order value (inr)"]);
      const cur = m.get(name) || { count: 0, valueStuck: 0 };
      cur.count += 1;
      cur.valueStuck += val;
      m.set(name, cur);
    }
    return [...m.entries()]
      .map(([name, cur]) => ({
        level,
        name,
        count: cur.count,
        percentageOfRto: rtoCount ? +((cur.count / rtoCount) * 100).toFixed(2) : 0,
        valueStuck: +cur.valueStuck.toFixed(2),
      }))
      .sort((a, b) => b.count - a.count);
  };
  const geoByState = makeGeo("state", (r) => r["state"]);
  const geoByCity = makeGeo("city", (r) => r["city"]);

  // Flagged high-value RTO orders
  const flaggedHighValue = rtoRows
    .filter((r) => num(r["order value (inr)"]) > config.rto.highValueThreshold)
    .map((r) => ({
      awb: clean(r["awb number"]),
      orderId: clean(r["order id"]),
      customer: clean(r["customer name"]),
      phone: clean(r["phone"]),
      city: clean(r["city"]),
      state: clean(r["state"]),
      orderValue: num(r["order value (inr)"]),
      rtoReason: clean(r["rto reason"]),
    }))
    .sort((a, b) => b.orderValue - a.orderValue);

  // Bonus: historical RTO count per customer
  const custMap = new Map();
  for (const r of rows) {
    const key = clean(r["phone"]) || clean(r["customer name"]) || "unknown";
    const cur = custMap.get(key) || { key, phone: clean(r["phone"]), name: clean(r["customer name"]), rtoCount: 0 };
    if (clean(r["current status"]) === "RTO") cur.rtoCount += 1;
    custMap.set(key, cur);
  }
  const highRiskCustomers = [...custMap.values()]
    .filter((c) => c.rtoCount >= config.rto.riskRepeatCount)
    .map((c) => ({
      customerKey: c.key,
      phone: c.phone || c.key,
      name: c.name,
      historicRtoCount: c.rtoCount,
      flag: "high_rto_risk",
    }))
    .sort((a, b) => b.historicRtoCount - a.historicRtoCount);

  // CSV: reason table + flattened geo table
  const csv = toCsv([
    ...reasonBreakdown.map((r) => ({ table: "reason", reason: r.reason, count: r.count, percentageOfRto: r.percentageOfRto })),
    ...[...geoByState, ...geoByCity].map((g) => ({ table: "geo", reason: `${g.level}:${g.name}`, count: g.count, percentageOfRto: g.percentageOfRto, valueStuck: g.valueStuck })),
  ], ["table", "reason", "count", "percentageOfRto", "valueStuck"]);

  return {
    summary: { totalShipments, rtoCount, rtoPercentage },
    reasonBreakdown,
    geoBreakdown: { state: geoByState, city: geoByCity },
    flaggedHighValue,
    highRiskCustomers,
    csv,
  };
}

module.exports = { rtoSummary, REQ };
