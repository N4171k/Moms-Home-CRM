// backend/src/middleware/validateColumns.js
//
// Validates that required columns exist in a parsed CSV table BEFORE a module
// runs — fails fast with a specific column-name error instead of a silent
// miscalculation. `requiredNorm` is an array of normalised (lower-case) column
// names the module needs.

function validateColumns(rows, requiredNorm) {
  if (!rows.length) {
    const err = new Error("CSV file contains no data rows");
    err.status = 400;
    throw err;
  }
  const sample = rows[0];
  const missing = requiredNorm.filter((c) => !(c in sample));
  if (missing.length) {
    const err = new Error(`Missing required column(s): ${missing.join(", ")}`);
    err.status = 400;
    err.missingColumns = missing;
    throw err;
  }
  return true;
}

module.exports = validateColumns;
