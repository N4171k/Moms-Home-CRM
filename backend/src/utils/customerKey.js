// backend/src/utils/customerKey.js
//
// Shared "identify a customer" logic. In the absence of a stable customer ID
// column across all files, we identify a customer by phone (Delhivery/GoKwik)
// or email-with-phone-fallback (Shopify).

// Normalise a phone number: strip non-digits, drop a leading "91" country code.
function normalisePhone(raw) {
  if (raw == null) return "";
  let digits = String(raw).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  return digits;
}

function normaliseEmail(raw) {
  if (raw == null) return "";
  return String(raw).trim().toLowerCase();
}

// Build a customer key with priority over a list of field pickers.
// pickers: array of { field, type: "phone"|"email"|"raw" }, checked in order.
function customerKey(row, pickers) {
  for (const p of pickers) {
    const val = row[p.field];
    if (val == null) continue;
    const cleaned = p.type === "phone"
      ? normalisePhone(val)
      : p.type === "email"
        ? normaliseEmail(val)
        : String(val).trim();
    if (cleaned) return cleaned;
  }
  return "";
}

module.exports = { customerKey, normalisePhone, normaliseEmail };
