// Card shell for charts — reuses the .table-card visual language.
export default function ChartCard({ title, subtitle, children }) {
  return (
    <div className="table-card">
      <div className="chart-head">
        <h4 className="table-title">{title}</h4>
        {subtitle && <span className="chart-subtitle">{subtitle}</span>}
      </div>
      {children}
    </div>
  );
}