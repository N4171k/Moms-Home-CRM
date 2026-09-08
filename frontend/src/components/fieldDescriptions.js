// One short line of context per editable config field, keyed by "section.leaf".
// UI-only help text — the values themselves stay in backend/src/config/defaultConfig.js.
export const FIELD_DESCRIPTIONS = {
  "rto.highValueThreshold": "INR order value above which an RTO shipment is flagged for urgent follow-up.",
  "rto.riskRepeatCount": "Historic RTOs per customer after which they are marked as a repeat-RTO risk flag.",
  "ndr.attemptWeight": "Weight given to delivery attempts in the 0\u2013100 priority score.",
  "ndr.valueWeight": "Weight given to order value in the 0\u2013100 priority score.",
  "ndr.maxOrderValueRef": "Reference INR value used to normalise order value before scoring.",
  "ndr.suggestedDateTimeWindow": "Recency window for the call list: today, this_week or all.",
  "returns.spikeMultiplier": "How many times the overall return rate a slice must cross before it is flagged as an anomaly.",
  "returns.minSampleSize": "Minimum rows a city/courier slice needs before its rate can be flagged.",
  "powerUsers.windowMonths": "Rolling window (months) used to aggregate each customer's orders.",
  "powerUsers.vipMinOrders": "Minimum total orders required to be segmented as VIP.",
  "powerUsers.vipMinLTV": "Minimum lifetime value (INR) required to be segmented as VIP.",
  "powerUsers.atRiskDays": "Days since last order after which a customer is considered at risk of churning.",
  "powerUsers.fallbackSegment": "Segment label used when no higher-priority rule matches.",
  "abandoned.highValueThreshold": "INR cart value above which a checkout counts as high-value.",
  "abandoned.goodCustomerMinOrders": "Historic orders a returning customer needs to count as a good customer.",
  "abandoned.goodCustomerMinLTV": "Historic LTV (INR) that alone makes a customer \u201Cgood\u201D.",
  "abandoned.requireBoth": "Priority queue requires high-value AND good-customer instead of either one.",
  "abandoned.recencyWeight": "Weight given to recency in the 0\u2013100 urgency score.",
  "abandoned.valueWeight": "Weight given to cart value in the 0\u2013100 urgency score.",
  "abandoned.recoveredValue": "Value of the recovered column that excludes a checkout (e.g. Yes is already converted).",
};

export const DEFAULT_TIP =
  "Thresholds and weights that drive this workflow's classification. Overrides the backend default for this run only.";

// Resolve help text for a field rendered by ConfigPanel, which receives the
// section object (leaf paths like "spikeMultiplier") plus the section key
// ("returns"). Full path = "returns.spikeMultiplier" -> FIELD_DESCRIPTIONS.
export function describeField(sectionKey, leafPath) {
  return FIELD_DESCRIPTIONS[`${sectionKey}.${leafPath}`] || DEFAULT_TIP;
}