// backend/src/modules/returnsAnalysis.js
//
// TASK 3 — Return Sheet — Return Reason & Pattern Analysis.
// Pure function: (rows, config) => result.

const { toCsv } = require("../utils/toCsv");

const REQ = ["current status", "return reason", "city", "courier partner"];

const clean = (v) => String(v == null ? "" : v).trim();
const num = (v) => {
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
  return Number.isNaN(n) ? 0 : n;
};

function returnsAnalysis(rows, config) {
  // Universe: Delivered or Returned rows define the base for return-rate math.
  const base = rows.filter((r) => {
    const s = clean(r["current status"]);
    return s === "Delivered" || s === "Returned";
  });
  const returned = base.filter((r) => clean(r["current status"]) === "Returned");
  const baseCount = base.length;
  const returnCount = returned.length;
  const overallReturnRate = baseCount ? +((returnCount / baseCount) * 100).toFixed(2) : 0;

  // Return reason breakdown
  const reasonMap = new Map();
  for (const r of returned) {
    const reason = clean(r["return reason"]) || "Unspecified";
    reasonMap.set(reason, (reasonMap.get(reason) || 0) + 1);
  }
  const reasonBreakdown = [...reasonMap.entries()]
    .map(([reason, count]) => ({ reason, count, percentageOfReturns: returnCount ? +((count / returnCount) * 100).toFixed(2) : 0 }))
    .sort((a, b) => b.count - a.count);

  // Slice return rates by city and by courier
  const sliceRate = (getter) => {
    const slice = new Map(); // name -> { total, returned }
    for (const r of base) {
      const name = clean(getter(r)) || "Unknown";
      const cur = slice.get(name) || { total: 0, returned: 0 };
      cur.total += 1;
      if (clean(r["current status"]) === "Returned") cur.returned += 1;
      slice.set(name, cur);
    }
    return [...slice.entries()].map(([name, cur]) => ({
      name,
      returnRate: cur.total ? +((cur.returned / cur.total) * 100).toFixed(2) : 0,
      sampleSize: cur.total,
      returned: cur.returned,
    }));
  };

  const citySlice = sliceRate((r) => r["city"]);
  const courierSlice = sliceRate((r) => r["courier partner"]);

  // Anomaly flag: slice rate > overallRate * spikeMultiplier AND sampleSize >= minSampleSize
  const flagSlice = (level, s) => {
    const isSpike =
      overallReturnRate > 0 &&
      s.returnRate > overallReturnRate * config.returns.spikeMultiplier &&
      s.sampleSize >= config.returns.minSampleSize;
    return { level, ...s, escalate: isSpike ? "Escalate to Product/Quality" : "" };
  };

  const cityByRate = citySlice.map((s) => flagSlice("city", s)).sort((a, b) => b.returnRate - a.returnRate);
  const courierByRate = courierSlice.map((s) => flagSlice("courier", s)).sort((a, b) => b.returnRate - a.returnRate);

  const escalations = [...cityByRate, ...courierByRate].filter((s) => s.escalate);

  // Auto-generated recommendation paragraph
  const recommendation = buildRecommendation(escalations, { overallReturnRate, returnCount });

  const csv = toCsv(
    [...reasonBreakdown.map((r) => ({ table: "reason", name: r.reason, count: r.count, rate: r.percentageOfReturns })),
      ...[...cityByRate, ...courierByRate].map((s) => ({ table: s.level, name: s.name, count: s.returned, rate: s.returnRate, sample: s.sampleSize, escalate: s.escalate })),
    ],
    ["table", "name", "count", "rate", "sample", "escalate"]
  );

  return {
    summary: { baseCount, returnCount, overallReturnRate },
    reasonBreakdown,
    cityBreakdown: cityByRate,
    courierBreakdown: courierByRate,
    escalations,
    recommendation,
    csv,
  };
}

function buildRecommendation(escalations, ctx) {
  if (!escalations.length) {
    return `Return rate is ${ctx.overallReturnRate}% (${ctx.returnCount} returns) and no city or courier slice crosses the configured anomaly threshold. No product/quality escalation is required.`;
  }
  const top = escalations.slice(0, 3);
  const names = top.map((s) => `${s.level} "${s.name}" (${s.returnRate}%)`).join(", ");
  // Pick dominant reason among returned rows of escalated slices for root-cause hint is complex;
  // keep the hint generic but data-informed.
  return `Return rate is ${ctx.overallReturnRate}% (${ctx.returnCount} returns). ${esc
    .length} slice(s) spike above the configured threshold and are flagged for escalation: ${names}. Review these for a systemic root cause (product, sizing, or courier handling) before further dispatch.`;
}

module.exports = { returnsAnalysis, REQ };
