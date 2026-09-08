// backend/src/config/defaultConfig.js
//
// THE SINGLE SOURCE OF TRUTH for every threshold, weight, mapping and
// segment rule used anywhere in the six processing modules.
//
// RULE (enforced by code review + a CI lint script — see scripts/check-no-hardcoded.js):
//   No business-logic literal may appear inside a module under /src/modules.
//   Every comparison value, weight and mapping must be read from this object.
//
// All values below are the shipped DEFAULTS. They are exposed via GET /api/config,
// editable in the frontend Settings panel, and communicated to modules as the
// `config` parameter of (rows, config) => result. Nothing is baked into logic.

module.exports = {
  rto: {
    highValueThreshold: 2000, // INR — Task 1 "needs priority follow-up" flag
    riskRepeatCount: 2, // Task 1 bonus — historic RTO count that flags "high RTO risk"
  },

  ndr: {
    attemptWeight: 0.6, // Task 2 priority score (0..100) weight: delivery attempts
    valueWeight: 0.4, // Task 2 priority score (0..100) weight: normalised order value
    maxOrderValueRef: 10000, // value is normalised as (value / maxOrderValueRef); combined with weights -> score on 0..100
    suggestedDateTimeWindow: "all", // "today" | "this_week" | "all" — call list window (default "all" so a fresh export shows everything)
    reasonActionMap: {
      // Configurable reason -> suggested_action dictionary (NOT an if/else chain).
      "Address incomplete/incorrect": "Send SMS/WhatsApp to confirm exact pin-code accurate address",
      "Customer not available": "Send WhatsApp to schedule a delivery slot",
      "Phone unreachable": "Send SMS requesting an alternate contact number",
      "COD amount not ready": "Send WhatsApp COD reminder with the exact amount due",
      "Recipient moved / not residing": "Call customer to confirm new address before re-attempt",
      "Incorrect pincode": "Verify pincode with customer via WhatsApp before re-attempt",
      defaultAction: "Call customer to confirm delivery details",
    },
  },

  returns: {
    spikeMultiplier: 1.5, // Task 3: return rate vs overall average that flags an anomaly
    minSampleSize: 5, // Task 3: min rows in a slice before an anomaly flag applies
  },

  cancellations: {
    alertBands: [
      // Each band is { minPct, severity }. Evaluated in order; a reason whose share of
      // the cancelled universe meets the band's minPct is assigned that severity.
      // The number of bands and their thresholds are configurable (not fixed to two).
      { minPct: 20, severity: "high" },
      { minPct: 10, severity: "watch" },
    ],
    reasonCategoryMap: {
      "Payment failed": "Payment",
      "Insufficient funds": "Payment",
      "Out of stock - cancelled by ops": "Stock",
      "Inventory unavailable": "Stock",
      "Duplicate order placed": "Customer-initiated",
      "Changed mind": "Customer-initiated",
      "Delayed delivery - lost interest": "Logistics",
      "Wrong address": "Logistics",
      defaultCategory: "Other",
    },
  },

  powerUsers: {
    windowMonths: 6, // Task 5: rolling window for order aggregation
    // Segments are a declarative rule list evaluated in priority order against the
    // per-customer metrics object m = {
    //   totalOrders, ltv, aov, daysSinceLastOrder
    // }.
    // Each rule: { name, match: (m, cfg) => boolean }.
    // Using cfg as the second argument keeps the values in THIS config object so the
    // module logic itself carries zero literals — the marketing team can redefine
    // "VIP" purely by editing config, not code.
    segments: [
      {
        name: "VIP",
        match: (m, cfg) => m.totalOrders >= cfg.vipMinOrders && m.ltv >= cfg.vipMinLTV,
      },
      {
        name: "At Risk of Churn",
        match: (m, cfg) => m.daysSinceLastOrder >= cfg.atRiskDays && m.totalOrders >= 2,
      },
      {
        name: "New Repeat Buyer",
        match: (m, cfg) => m.totalOrders === 2 && m.daysSinceLastOrder < cfg.atRiskDays,
      },
    ],
    fallbackSegment: "Active",
    vipMinOrders: 4, // VIP rule scalar (INR-independent)
    vipMinLTV: 15000, // VIP rule scalar (INR)
    atRiskDays: 60, // At-Risk rule scalar (days)
    segmentActionMap: {
      VIP: "Early access / loyalty perk",
      "At Risk of Churn": "Win-back discount code",
      "New Repeat Buyer": "Nurture with category recommendation",
      Active: "Standard lifecycle email flow",
    },
  },

  abandoned: {
    highValueThreshold: 3000, // Task 6: "high value" cart threshold (INR)
    goodCustomerMinOrders: 1, // Task 6: "good customer" needs >= this many historic orders
    goodCustomerMinLTV: 5000, // Task 6: "good customer" if historic LTV >= this (INR)
    requireBoth: false, // Task 6: false = priority if high-value OR good-customer; true = AND
    recencyWeight: 0.5, // Task 6 urgency score (0..100) weight: recency
    valueWeight: 0.5, // Task 6 urgency score (0..100) weight: cart value
    recoveredValue: "Yes", // Task 6: value of "Checkout Recovered" that means already converted
  },
};
