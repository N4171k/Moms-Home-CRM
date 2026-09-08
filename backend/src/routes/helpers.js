// backend/src/routes/helpers.js
//
// Shared request handling for the six task endpoints. Implements the uniform
// multipart envelope: fields `file` (required) and `config` (optional JSON).
// Runs: upload -> parse -> validate -> buildEffectiveConfig -> module -> JSON.

const { uploadSingle } = require("../middleware/upload");
const { parseCsv } = require("../parsers/csvParser");

// Creates an Express route handler that wires one task module to an endpoint.
// opts: { module, requiredColumns, extractConfig }
//   module: (rows, config, refDate) => result  (pure function)
//   requiredColumns: array of normalised header names the module needs
//   refDate: optional fn(req) => Date to supply a reference date override
function makeTaskRoute(module, requiredColumns, refDateFn) {
  return (req, res, next) => {
    uploadSingle(req, res, (err) => {
      if (err) return next(err);
      if (!req.file) return next(Object.assign(new Error("No file uploaded. Expected multipart field `file`."), { status: 400 }));

      try {
        const { rows } = parseCsv(req.file.buffer, { header: true });
        validateColumnsInline(rows, requiredColumns);

        const configBody = req.body && req.body.config ? JSON.parse(req.body.config) : {};
        const effectiveConfig = require("../config/mergeConfig").buildEffectiveConfig(configBody);

        const refDate = refDateFn ? refDateFn(req) : new Date();
        const result = module(rows, effectiveConfig, refDate);

        res.json({ ok: true, errors: [], ...result });
      } catch (e) {
        next(e);
      }
    });
  };
}

function validateColumnsInline(rows, requiredColumns) {
  const validateColumns = require("../middleware/validateColumns");
  validateColumns(rows, requiredColumns);
}

module.exports = { makeTaskRoute, uploadSingle };