// backend/src/utils/dateMath.js
//
// Shared recency / window calculation helpers used across modules.
// All date handling is timezone-agnostic "local-ish" date math on ISO strings
// or 'YYYY-MM-DD' / 'YYYY-MM-DD HH:mm' values, which is how the sample CSVs encode dates.

function parseDate(v) {
  if (v == null || v === "") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Whole days between two dates (b - a), truncating time-of-day differences.
function daysBetween(a, b) {
  const da = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const db = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  return Math.round((db - da) / 86400000);
}

// Whole minutes between two Date objects.
function minutesBetween(a, b) {
  return Math.round((b - a) / 60000);
}

// Is `date` within the trailing N months ending at `endDate`?
function withinMonths(date, endDate, months) {
  if (!date || !endDate) return false;
  const start = new Date(endDate.getFullYear(), endDate.getMonth() - months, endDate.getDate());
  return date >= start && date <= endDate;
}

// Stringify a Date in YYYY-MM-DD form (local).
function toDateString(d) {
  if (!d) return "";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

module.exports = { parseDate, daysBetween, minutesBetween, withinMonths, toDateString };
