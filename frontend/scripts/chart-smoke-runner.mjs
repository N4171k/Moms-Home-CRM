// Headless SSR smoke test: renders the three chart components with REAL API
// payloads (fetched live from the backend) and asserts the SVG markup.
import { readFileSync } from "node:fs";
import { } from "node:process";
import { pathToFileURL, fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const entryPath = process.argv[2];
const outPath = join(here, "chart-smoke-out.mjs");

await build({
  entryPoints: [entryPath],
  outfile: outPath,
  bundle: true,
  format: "esm",
  platform: "node",
  packages: "external",
  jsx: "automatic",
});
const charts = await import(pathToFileURL(outPath).href);

const BASE = "http://localhost:4000/api";
const SAMPLE = "C:/Users/Nismo/Desktop/MOMS HOME/task/backend/sample-data";

const csv = (name) => readFileSync(`${SAMPLE}/${name}`);

async function runTask(endpoint, file, extraCfg) {
  const fd = new FormData();
  fd.append("file", new Blob([csv(file)], { type: "text/csv" }), file);
  if (extraCfg) fd.append("config", JSON.stringify(extraCfg));
  const res = await fetch(`${BASE}/${endpoint}`, { method: "POST", body: fd });
  const body = await res.json();
  if (!body.ok) throw new Error(`${endpoint}: ${body.error}`);
  return body;
}

const assert = (cond, label) => {
  if (!cond) throw new Error(`FAIL: ${label}`);
};

async function main() {

  // --- RTO ---
  const rto = await runTask("rto", "delhivery_shipments_raw.csv");
  let html = charts.renderDonut(rto.reasonBreakdown, "reason", "count");
  assert(html.includes("donut-seg") && html.includes("legend-row"), `RTO donut: ${html.length} chars`);
  html = charts.renderBar(rto.geoBreakdown.city, "name", "valueStuck");
  assert((html.match(/bar-row/g) || []).length === rto.geoBreakdown.city.length, `RTO city bar: ${html.length} chars`);

  // --- NDR ---
  const ndr = await runTask("ndr", "delhivery_shipments_raw.csv", { ndr: { suggestedDateTimeWindow: "all" } });
  assert(ndr.callList.every((r) => r.priorityScore >= 0 && r.priorityScore <= 100), "NDR priorityScore within 0..100");
  html = charts.renderDonut(ndr.groupedByReason, "reason", "count");
  assert(html.includes("donut-seg"), `NDR donut: ${html.length} chars`);
  html = charts.renderLine(ndr.callList, "awb", "priorityScore");
  assert(html.includes("line-path") && html.includes("line-grid"), `NDR line: ${html.length} chars`);

  // --- Returns ---
  const returns = await runTask("returns", "delhivery_shipments_raw.csv");
  html = charts.renderBar(returns.cityBreakdown, "name", "returnRate", { colorFor: (r) => (r.escalate ? "#C0392B" : "#B3541E") });
  assert((html.match(/bar-row/g) || []).length === returns.cityBreakdown.length && html.includes("bar-fill"), `Returns city bar: ${html.length} chars`);
  html = charts.renderDonut(returns.reasonBreakdown, "reason", "count");
  assert((html.match(/donut-seg/g) || []).length >= 1, `Returns donut: ${html.length} chars`);

  // --- Cancellations ---
  const canc = await runTask("cancellations", "shopify_orders_raw.csv");
  html = charts.renderBar(canc.reasonBreakdown, "reason", "count", { colorFor: (r) => (r.alertSeverity ? "#C0392B" : "#6B7280") });
  assert(html.includes("bar-fill"), `Cancellations bar: ${html.length} chars`);
  html = charts.renderBar(canc.reasonBreakdown, "reason", "totalValue");
  assert(html.includes("bar-fill"), `Cancellations value bar: ${html.length} chars`);

  // --- Power Users ---
  const pu = await runTask("power-users", "shopify_orders_raw.csv");
  const segs = Object.entries(pu.segmentCounts).map(([name, count]) => ({ name, count }));
  html = charts.renderDonut(segs, "name", "count");
  assert(html.includes("donut-seg"), `PowerUsers donut: ${html.length} chars`);
  html = charts.renderBar(pu.rankedCustomers, "customer", "ltv");
  assert((html.match(/bar-row/g) || []).length === pu.rankedCustomers.length, `PowerUsers bar: ${html.length} chars`);
  html = charts.renderLine(pu.rankedCustomers, "customer", "ltv");
  assert(html.includes("line-path"), `PowerUsers line: ${html.length} chars`);

  // --- Abandoned ---
  const ab = await runTask("abandoned", "gokwik_abandoned_checkouts_raw.csv");
  assert(ab.priorityList.every((r) => r.urgencyScore >= 0 && r.urgencyScore <= 100), "urgencyScore within 0..100");
  html = charts.renderBar(ab.priorityList, "checkoutId", "cartValue");
  assert(html.includes("bar-fill"), `Abandoned bar: ${html.length} chars`);
  html = charts.renderLine(ab.priorityList, "checkoutId", "urgencyScore");
  assert(html.includes("line-path"), `Abandoned line: ${html.length} chars`);

  // --- Pagination (DataTable) ---
  const many = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));
  html = charts.renderTable(many, { defaultPageSize: 10 });
  const dataRows = (html.match(/<tr>/g) || []).length - 1; // minus header row
  assert(dataRows === 10, `Table page1 rows=10 (got ${dataRows})`);
  assert(html.includes("Showing 1\u201310 of 25"), "Table page1 summary text");
  assert(html.includes("1 / 3") && html.includes("Next \u203A"), "Table page1 controls");
  html = charts.renderTable(many.slice(0, 5), { defaultPageSize: 10 });
  assert(/Showing 1\u20135 of 5/.test(html), "Table small no-control summary");
  assert(!html.includes("btn-page"), "Table small hides pager buttons");
  html = charts.renderTable(many, { defaultPageSize: 100 });
  assert(!html.includes("btn-page") && !html.includes("pagination-page"), "Table 100/page shows no pager");

  // --- ConfigPanel info buttons ---
  const section = { spikeMultiplier: 1.5, minSampleSize: 5 };
  html = charts.renderConfigPanel(section, "returns");
  assert((html.match(/info-btn/g) || []).length === 2, "ConfigPanel renders info button per field");
  assert(html.includes('aria-label="What does spikeMultiplier do?"') && html.includes('aria-expanded="false"'), "ConfigPanel info button a11y attribs");
  assert(html.includes('for="cfg-returns-spikeMultiplier"') && html.includes('id="cfg-returns-spikeMultiplier"'), "ConfigPanel label-input association");
  assert(html.includes('inputMode="decimal"'), "ConfigPanel number input inputmode");

  // --- Field description resolution (per-field, not the fallback) ---
  const fieldDesc = await import(pathToFileURL(join(here, "..", "src", "components", "fieldDescriptions.js")).href);
  assert(
    fieldDesc.describeField("returns", "spikeMultiplier") === "How many times the overall return rate a slice must cross before it is flagged as an anomaly.",
    "describeField returns field-specific text"
  );
  assert(fieldDesc.describeField("unknown", "anything") === fieldDesc.DEFAULT_TIP, "describeField falls back for unknown fields");
  assert(
    fieldDesc.describeField("rto", "highValueThreshold") !== fieldDesc.describeField("abandoned", "highValueThreshold"),
    "section-key collision disambiguated (rto vs abandoned highValueThreshold)"
  );

  console.log("ALL CHART SSR SMOKE TESTS PASSED");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});