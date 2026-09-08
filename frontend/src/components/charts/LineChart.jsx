import ChartCard from "./ChartCard.jsx";

// SVG line/area chart. Plots (labelKey, valueKey) across data in array order.
// yTicks: number of horizontal gridlines. valueFormatter for the y-axis labels.
export default function LineChart({
  title,
  subtitle,
  data = [],
  labelKey,
  valueKey,
  color = "#1f3a5f",
  valueFormatter = (v) => String(v),
  yTicks = 4,
  height = 220,
  showDots = true,
}) {
  const W = 640;
  const H = height;
  const PAD = { top: 14, right: 14, bottom: 30, left: 56 };

  if (!data.length) {
    return (
      <ChartCard title={title} subtitle={subtitle}>
        <div className="chart-empty">No data to display.</div>
      </ChartCard>
    );
  }

  const vals = data.map((d) => Number(d[valueKey]) || 0);
  const max = Math.max(...vals, 1);
  const min = Math.min(...vals, 0);
  const range = max - min || 1;

  const ix = (i) => PAD.left + (i / Math.max(1, data.length - 1)) * (W - PAD.left - PAD.right);
  const iy = (v) => PAD.top + (1 - (v - min) / range) * (H - PAD.top - PAD.bottom);

  const pts = data.map((d, i) => [ix(i), iy(Number(d[valueKey]) || 0)]);
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${(H - PAD.bottom).toFixed(1)} L${pts[0][0].toFixed(1)},${(H - PAD.bottom).toFixed(1)} Z`;
  const gradId = `linefill-${color.replace(/[^a-z0-9]/gi, "")}`;

  const totalLabels = 6;
  const labelStep = Math.max(1, Math.floor((data.length - 1) / (totalLabels - 1)));

  const ticks = Array.from({ length: yTicks + 1 }, (_, i) => min + (range * i) / yTicks);

  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div className="line-chart">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={title}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={PAD.left} x2={W - PAD.right} y1={iy(t)} y2={iy(t)} className="line-grid" />
              <text x={PAD.left - 8} y={iy(t) + 4} textAnchor="end" className="line-axis">
                {valueFormatter(+t.toFixed(1))}
              </text>
            </g>
          ))}
          <path d={area} fill={`url(#${gradId})`} />
          <path d={line} fill="none" stroke={color} strokeWidth="2.5" className="line-path" />
          {showDots &&
            pts.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="3.4" fill={color} className="line-dot" />
            ))}
          {data.map((d, i) =>
            i % labelStep === 0 || i === data.length - 1 ? (
              <text key={i} x={ix(i)} y={H - 8} textAnchor="middle" className="line-axis">
                {truncate(String(d[labelKey]), 12)}
              </text>
            ) : null
          )}
        </svg>
      </div>
    </ChartCard>
  );
}

const truncate = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}\u2026` : s);