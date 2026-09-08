// backend/test/api.test.js
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const { createApp } = require("../src/app");

const SAMPLE = path.join(__dirname, "..", "sample-data");

// Build a multipart/form-data body string for a file + optional extra fields.
function buildMultipart({ filePath, fields = {} }) {
  const boundary = "----crmtest" + Date.now().toString(16);
  const chunks = [];

  for (const [k, v] of Object.entries(fields)) {
    chunks.push(`--${boundary}\r\n`);
    chunks.push(`Content-Disposition: form-data; name="${k}"\r\n\r\n`);
    chunks.push(`${v}\r\n`);
  }

  if (filePath) {
    const content = fs.readFileSync(filePath, "utf-8");
    chunks.push(`--${boundary}\r\n`);
    chunks.push(`Content-Disposition: form-data; name="file"; filename="${path.basename(filePath)}"\r\n`);
    chunks.push("Content-Type: text/csv\r\n\r\n");
    chunks.push(content + "\r\n");
  }

  chunks.push(`--${boundary}--\r\n`);
  return {
    body: chunks.join(""),
    headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
  };
}

function request(app, method, url, { filePath, fields = {}, jsonBody } = {}) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      const base = `http://127.0.0.1:${port}`;
      const init = { method };

      if (filePath || Object.keys(fields).length) {
        const mp = buildMultipart({ filePath, fields });
        init.headers = { ...mp.headers };
        init.body = mp.body;
      } else if (jsonBody !== undefined) {
        init.headers = { "content-type": "application/json" };
        init.body = JSON.stringify(jsonBody);
      }

      fetch(base + url, init)
        .then(async (res) => ({ status: res.status, body: await res.json().catch(() => ({})) }))
        .then(resolve)
        .catch(reject)
        .finally(() => server.close());
    });
  });
}

test("GET /api/health", async () => {
  const app = createApp();
  const res = await request(app, "GET", "/api/health");
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.ok, true);
});

test("GET /api/config returns full defaults", async () => {
  const app = createApp();
  const res = await request(app, "GET", "/api/config");
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.config.rto.highValueThreshold);
  assert.ok(res.body.config.abandoned.highValueThreshold);
});

test("GET /api/config?task=rto returns just that task", async () => {
  const app = createApp();
  const res = await request(app, "GET", "/api/config?task=ndr");
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.config.attemptWeight);
});

test("PUT /api/config validates and normalises without persisting", async () => {
  const app = createApp();
  const res = await request(app, "PUT", "/api/config", { jsonBody: { rto: { highValueThreshold: 1234 } } });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.ok, true);
  assert.strictEqual(res.body.config.rto.highValueThreshold, 1234);
  assert.strictEqual(res.body.config.rto.riskRepeatCount, 2);
});

test("POST /api/rto processes the sample file end-to-end", async () => {
  const app = createApp();
  const filePath = path.join(SAMPLE, "delhivery_shipments_raw.csv");
  const res = await request(app, "POST", "/api/rto", { filePath, fields: {} });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.ok, true);
  assert.strictEqual(res.body.summary.totalShipments, 32);
  assert.strictEqual(res.body.summary.rtoCount, 11);
  assert.ok(res.body.csv.length > 10);
});

test("POST /api/rto accepts a config override in the request body", async () => {
  const app = createApp();
  const filePath = path.join(SAMPLE, "delhivery_shipments_raw.csv");
  const res = await request(app, "POST", "/api/rto", {
    filePath,
    fields: { config: JSON.stringify({ rto: { highValueThreshold: 99999 } }) },
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.flaggedHighValue.length, 0); // nothing above 99999
});

test("POST /api/ndr returns priority-sorted call list", async () => {
  const app = createApp();
  const filePath = path.join(SAMPLE, "delhivery_shipments_raw.csv");
  const res = await request(app, "POST", "/api/ndr", { filePath, fields: {} });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.callList.length, 7);
});

test("POST /api/returns returns escalations array", async () => {
  const app = createApp();
  const filePath = path.join(SAMPLE, "delhivery_shipments_raw.csv");
  const res = await request(app, "POST", "/api/returns", { filePath, fields: {} });
  assert.strictEqual(res.status, 200);
  assert.ok(Array.isArray(res.body.escalations));
  assert.ok(res.body.recommendation.length > 0);
});

test("POST /api/cancellations processes shopify sample", async () => {
  const app = createApp();
  const filePath = path.join(SAMPLE, "shopify_orders_raw.csv");
  const res = await request(app, "POST", "/api/cancellations", { filePath, fields: {} });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.summary.totalOrders, 40);
  assert.strictEqual(res.body.summary.cancelledCount, 20);
});

test("POST /api/power-users processes shopify sample", async () => {
  const app = createApp();
  const filePath = path.join(SAMPLE, "shopify_orders_raw.csv");
  const res = await request(app, "POST", "/api/power-users", { filePath, fields: {} });
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.rankedCustomers.length > 0);
  assert.ok(res.body.segmentCounts.VIP !== undefined || res.body.segmentCounts.Active !== undefined);
});

test("POST /api/abandoned processes gokwik sample and returns priority list", async () => {
  const app = createApp();
  const filePath = path.join(SAMPLE, "gokwik_abandoned_checkouts_raw.csv");
  const res = await request(app, "POST", "/api/abandoned", { filePath, fields: {} });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.summary.totalOpen, 18);
  assert.ok(res.body.priorityList.length > 0);
});

test("Missing required columns returns 400 with specific error", async () => {
  const app = createApp();
  const filePath = path.join(SAMPLE, "shopify_orders_raw.csv");
  // Upload the shopify file to /api/rto which needs delhivery columns.
  const res = await request(app, "POST", "/api/rto", { filePath, fields: {} });
  assert.strictEqual(res.status, 400);
  assert.strictEqual(res.body.ok, false);
  assert.ok(res.body.error.includes("Missing required column"));
});

test("No file uploaded returns 400", async () => {
  const app = createApp();
  const res = await request(app, "POST", "/api/rto");
  assert.strictEqual(res.status, 400);
});