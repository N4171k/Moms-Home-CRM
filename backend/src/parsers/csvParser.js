// backend/src/parsers/csvParser.js
//
// papaparse-based buffer -> array of row objects with normalised header names.
// Header normalisation: trim whitespace, collapse internal whitespace, and
// normalise to lower-case for matching so real exports with cosmetic header
// drift still parse. The original casing is preserved in each key's canonical
// form via the HEADER_CANON map (see usage in modules).

const Papa = require("papaparse");

// Normalise a header string: lower-case + collapse whitespace.
function normaliseHeader(s) {
  return String(s).toLowerCase().replace(/\s+/g, " ").trim();
}

// Parse a CSV buffer/string into an array of { normalisedKey: originalValue }.
// Returns { rows, headers }
//   - headers: array of the ORIGINAL header strings (first row).
//   - rows: array of objects keyed by normalised header.
function parseCsv(buffer, { header = true } = {}) {
  const rawText = Buffer.isBuffer(buffer) ? buffer.toString("utf-8") : buffer;
  const result = Papa.parse(rawText, { header, skipEmptyLines: "greedy" });

  if (result.errors && result.errors.length) {
    // Distinguish fatal parse errors from recoverable per-row issues.
    const fatal = result.errors.filter((e) => e.type === "Delimiter" || e.code === "TooFewFields" || e.code === "TooManyFields");
    if (fatal.length) {
      const err = new Error(`CSV parse error: ${fatal[0].message} (row ${fatal[0].row})`);
      err.status = 400;
      throw err;
    }
  }

  if (!header) {
    // Headerless mode: rows come back as arrays.
    return { rows: result.data, headers: [] };
  }

  const headers = (result.meta.fields || []).slice();
  const rows = result.data.map((raw) => {
    const out = {};
    for (const key of Object.keys(raw)) {
      out[normaliseHeader(key)] = raw[key];
    }
    return out;
  });

  return { rows, headers };
}

// Given a row and a list of required normalised columns, throw a 400 if any is missing.
function assertColumns(row, requiredNorm) {
  // Checked per-row by the caller; presence is evaluated on the whole table.
  const missing = requiredNorm.filter((c) => !(c in row));
  if (missing.length) {
    const err = new Error(`Missing column(s): ${missing.join(", ")}`);
    err.status = 400;
    err.missingColumns = missing;
    throw err;
  }
}

module.exports = { parseCsv, normaliseHeader, assertColumns };
