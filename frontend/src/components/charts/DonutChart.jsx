import ChartCard from "./ChartCard.jsx";

export const PALETTE = ["#1f3a5f", "#2e6e4e", "#b3541e", "#c0392b", "#7c3aed", "#2563eb", "#6b7280", "#0e8044", "#9c4221", "#0d95a8"];

// Donut chart with legend (SVG, zero deps).
export default function DonutChart({
  title,
  subtitle,
  data = [],
  labelKey,
  valueKey,
  palette = PALETTE,
  valueFormatter = (v) => String(v),
  centerLabel,
  size = 200,
  thickness = 26,
}) {
  if (!data.length) {
    return (
      <ChartCard title={title} subtitle={subtitle}>
        <div className="chart-empty">No data to display.</div>
      </ChartCard>
    );
  }

  const total = data.reduce((s, d) => s + (Number(d[valueKey]) || 0), 0);
  const radius = size / 2 - thickness / 2;
  const C = 2 * Math.PI * radius;
  let offset = 0;
  const slices = data.map((d, i) => {
    const v = Number(d[valueKey]) || 0;
    const frac = total ? v / total : 0;
    const s = { ...d, v, frac, color: palette[i % palette.length], dash: frac * C, offset };
    offset += frac * C;
    return s;
  });

  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div className="donut-wrap">
        <div className="donut-svg">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--light)" strokeWidth={thickness} />
            {slices.map((s, i) =>
              s.frac > 0 ? (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={thickness}
                  strokeDasharray={`${s.dash} ${C - s.dash}`}
                  strokeDashoffset={-s.offset}
                  className="donut-seg"
                >
                  <title>{`${s[labelKey]}: ${valueFormatter(s.v)}`}</title>
                </circle>
              ) : null
            )}
            <text x={size / 2} y={size / 2 - 4} textAnchor="middle" className="donut-total">
              {centerLabel ?? valueFormatter(total)}
            </text>
            <text x={size / 2} y={size / 2 + 16} textAnchor="middle" className="donut-total-label">
              total
            </text>
          </svg>
        </div>
        <div className="chart-legend">
          {slices.map((s, i) => (
            <div className="legend-row" key={i}>
              <span className="legend-swatch" style={{ background: s.color }} />
              <span className="legend-label" title={String(s[labelKey])}>
                {String(s[labelKey])}
              </span>
              <span className="legend-val">{valueFormatter(s.v)}</span>
              <span className="legend-pct">{total ? percent(s.frac * 100) : "0%"}</span>
            </div>
          ))}
        </div>
      </div>
    </ChartCard>
  );
}

const percent = (v) => `${Math.round(v)}%`;