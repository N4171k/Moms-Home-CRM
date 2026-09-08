import TaskPage from "../components/TaskPage.jsx";
import SummaryCard from "../components/SummaryCard.jsx";
import DataTable from "../components/DataTable.jsx";
import FlagBadge, { severityMap } from "../components/FlagBadge.jsx";
import BarChart from "../components/charts/BarChart.jsx";
import { inr, count } from "../components/charts/fmt.js";
import { endpoints } from "../api/endpoints.js";

const severityColor = (sev) =>
  sev === "High" ? "#C0392B" : sev === "Medium" ? "#B3541E" : sev === "Low" ? "#2563EB" : "#6B7280";

export default function CancellationAudit() {
  return (
    <TaskPage
      title="Cross-Checking Order Cancellations"
      subtitle="Overall cancellation rate, reason/category breakdown and configurable alert bands"
      sourceFile="shopify_orders_raw.csv"
      configKey="cancellations"
      endpoint={endpoints.cancellations}
      renderResult={(res) => (
        <div>
          <SummaryCard
            metrics={[
              { label: "Total Orders", value: res.summary?.totalOrders },
              { label: "Cancelled + Refunded", value: res.summary?.cancelledCount, color: "#B3541E" },
              { label: "Cancellation Rate", value: res.summary?.overallRate, formatter: "pct", color: "#B3541E" },
            ]}
          />
          {res.alerts?.length > 0 && (
            <div className="table-card">
              <h4 className="table-title">Active Alerts</h4>
              {res.alerts.map((a, i) => (
                <div key={i} className="alert-row">
                  <FlagBadge value={a.thresholdBreached} map={severityMap} />
                  <span>
                    {a.reason} — {a.percentage}% of cancellations
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="chart-grid">
            <BarChart
              title="Cancellations by Reason"
              subtitle="count; colour = alert severity"
              data={res.reasonBreakdown}
              labelKey="reason"
              valueKey="count"
              valueFormatter={count}
              colorFor={(r) => severityColor(r.alertSeverity)}
            />
            <BarChart
              title="Order Value Lost per Reason"
              subtitle="INR"
              data={res.reasonBreakdown}
              labelKey="reason"
              valueKey="totalValue"
              color="#7C3AED"
              valueFormatter={inr}
            />
          </div>
          <DataTable
            title="Cancellation Reason Breakdown (detail)"
            rows={res.reasonBreakdown}
            columns={["reason", "count", "percentageOfCancelled", "totalValue", "category", "alertSeverity"].map((k) => ({ key: k, label: k }))}
          />
        </div>
      )}
    />
  );
}