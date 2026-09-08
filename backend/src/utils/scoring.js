// backend/src/utils/scoring.js
//
// Shared weighted-priority-score function used by Task 2 (NDR) and Task 6
// (Abandoned Checkouts). Deliberately generic so both modules reuse the same
// logic — weights always come from the config object, never from literals.

// Computes a weighted score on a 0..100 scale where each component is
// normalised by dividing by a reference max value (clamped to 1). The result
// is divided by the total weight so the score is always "out of 100",
// regardless of how the configured weights happen to sum.
//
// params: { components: [{ value, weight, max }], reciprocal?: { value, weight, max } }
//   - `reciprocal` terms are inverted (recency: smaller time = more urgent),
//     so for those, contribution = reciprocalWeight * (1 - value/max).
function weightedScore({ components = [], reciprocal = null }) {
  let total = 0;
  let weightSum = 0;
  for (const c of components) {
    if (c.value == null || !c.max) continue;
    const norm = Math.min(c.value / c.max, 1);
    total += c.weight * norm;
    weightSum += c.weight;
  }
  if (reciprocal && reciprocal.value != null && reciprocal.max) {
    const norm = Math.min(reciprocal.value / reciprocal.max, 1);
    total += reciprocal.weight * (1 - norm);
    weightSum += reciprocal.weight;
  }
  if (!weightSum) return 0;
  return Math.min(100, Number(((total / weightSum) * 100).toFixed(2)));
}

module.exports = { weightedScore };