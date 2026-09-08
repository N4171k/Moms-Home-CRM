// backend/src/app.js
//
// Express app assembly: CORS scoped to ALLOWED_ORIGIN, JSON + multipart body
// handling, all /api routes, health + config routes, and a uniform error handler.

const express = require("express");
const cors = require("cors");

const defaults = require("./config/defaultConfig");
const { buildEffectiveConfig } = require("./config/mergeConfig");
const { makeTaskRoute } = require("./routes/helpers");

const rtoSummary = require("./modules/rtoSummary");
const ndrTracker = require("./modules/ndrTracker");
const returnsAnalysis = require("./modules/returnsAnalysis");
const cancellationAudit = require("./modules/cancellationAudit");
const powerUsers = require("./modules/powerUsers");
const abandonedCheckouts = require("./modules/abandonedCheckouts");

const errorHandler = require("./middleware/errorHandler");

function createApp() {
  const app = express();

  const allowed = process.env.ALLOWED_ORIGIN;
  app.use(cors({
    origin: allowed ? allowed.split(",").map((s) => s.trim()) : (process.env.NODE_ENV === "production" ? false : true),
  }));
  app.use(express.json({ limit: "2mb" }));

  // ---- Task endpoints ------------------------------------------------
  app.post("/api/rto", makeTaskRoute(rtoSummary.rtoSummary, rtoSummary.REQ));
  app.post("/api/ndr", makeTaskRoute(ndrTracker.ndrTracker, ndrTracker.REQ, (req) => {
    if (req.body && req.body.referenceDate) return new Date(req.body.referenceDate);
    return new Date();
  }));
  app.post("/api/returns", makeTaskRoute(returnsAnalysis.returnsAnalysis, returnsAnalysis.REQ));
  app.post("/api/cancellations", makeTaskRoute(cancellationAudit.cancellationAudit, cancellationAudit.REQ));
  app.post("/api/power-users", makeTaskRoute(powerUsers.powerUsers, powerUsers.REQ, (req) => {
    if (req.body && req.body.referenceDate) return new Date(req.body.referenceDate);
    return new Date();
  }));
  app.post("/api/abandoned", makeTaskRoute(abandonedCheckouts.abandonedCheckouts, abandonedCheckouts.REQ, (req) => {
    if (req.body && req.body.referenceDate) return new Date(req.body.referenceDate);
    return new Date();
  }));

  // ---- Config endpoints ---------------------------------------------
  app.get("/api/config", (req, res) => {
    const task = req.query.task;
    if (task) {
      if (!defaults[task]) {
        return res.status(404).json({ ok: false, error: `Unknown task config: ${task}`, errors: [] });
      }
      return res.json({ ok: true, task, config: defaults[task] });
    }
    res.json({ ok: true, config: defaults });
  });

  app.put("/api/config", (req, res) => {
    const body = req.body || {};
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ ok: false, error: "Invalid config payload", errors: [] });
    }
    const merged = buildEffectiveConfig(body);
    res.json({ ok: true, config: merged });
  });

  // ---- Health -------------------------------------------------------
  app.get("/api/health", (req, res) => {
    res.json({ ok: true, version: "1.0.0" });
  });

  // 404
  app.use((req, res) => {
    res.status(404).json({ ok: false, error: `Not found: ${req.method} ${req.path}`, errors: [] });
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };