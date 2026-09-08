import ChartCard from "./ChartCard.jsx";

// Horizontal CSS bar chart. Zero deps, responsive, sorted by value by default.
// data: array of objects; labelKey/valueKey: field names; colorFor: (row) => css color.
export default function BarChart({
  title,
  subtitle,
  data = [],
  labelKey,
  valueKey,
  color = "#1f3a5f",
  colorFor,
  valueFormatter = (v) => String(v),
  sort = "desc",
  maxBars,
  emptyText = "No data to display.",
}) {
  let rows = data;
  if (sort === "desc") rows = [...data].sort((a, b) => Number(b[valueKey]) - Number(a[valueKey]));
  else if (sort === "asc") rows = [...data].sort((a, b) => Number(a[valueKey]) - Number(b[valueKey]));
  if (maxBars) rows = rows.slice(0, maxBars);

  if (!rows.length) {
    return (
      <ChartCard title={title} subtitle={subtitle}>
        <div className="chart-empty">{emptyText}</div>
      </ChartCard>
    );
  }

  const max = Math.max(...rows.map((r) => Number(r[valueKey]) || 0)) || 1;

  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div className="bar-chart">
        {rows.map((r, i) => {
          const v = Number(r[valueKey]) || 0;
          const width = Math.max(2, (v / max) * 100);
          const fill = colorFor ? colorFor(r, i) : color;
          return (
            <div className="bar-row" key={i}>
              <div className="bar-label" title={String(r[labelKey])}>
                {String(r[labelKey])}
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${width}%`, background: fill }} />
              </div>
              <div className="bar-value">{valueFormatter(v)}</div>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}