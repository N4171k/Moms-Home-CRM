// KPI tiles (counts, %, totals) — one tile per metric.
export default function SummaryCard({ metrics = [] }) {
  if (!metrics.length) return null;
  return (
    <div className="summary-grid">
      {metrics.map((m, i) => (
        <div className="summary-card" key={i}>
          <div className="summary-value" style={m.color ? { color: m.color } : undefined}>
            {typeof m.value === "number" ? formatMetric(m) : m.value}
          </div>
          <div className="summary-label">{m.label}</div>
        </div>
      ))}
    </div>
  );
}

function formatMetric(m) {
  if (m.formatter === "inr") {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(m.value);
  }
  if (m.formatter === "pct") return `${m.value}%`;
  return m.value.toLocaleString("en-IN");
}