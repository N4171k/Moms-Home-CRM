// backend/src/utils/toCsv.js
//
// JSON result -> CSV string. Uses papaparse.unparse so objects/arrays are
// stringified deterministically. Used to build the downloadable CSV for each
// task response.

const Papa = require("papaparse");

// headers: array of column keys (or undefined to derive from first row of data).
// rows: array of plain objects.
function toCsv(rows, headers) {
  return Papa.unparse({
    fields: headers || undefined,
    data: rows,
  });
}

module.exports = { toCsv };
