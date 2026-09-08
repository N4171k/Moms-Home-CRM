import TaskPage from "../components/TaskPage.jsx";
import SummaryCard from "../components/SummaryCard.jsx";
import DataTable from "../components/DataTable.jsx";
import DonutChart from "../components/charts/DonutChart.jsx";
import BarChart from "../components/charts/BarChart.jsx";
import { count, percent } from "../components/charts/fmt.js";
import { endpoints } from "../api/endpoints.js";

export default function ReturnsAnalysis() {
  return (
    <TaskPage
      title="Return Sheet — Return Reason & Pattern Analysis"
      subtitle="Return rate, reason breakdown and anomaly flags for city / courier slices"
      sourceFile="delhivery_shipments_raw.csv"
      configKey="returns"
      endpoint={endpoints.returns}
      renderResult={(res) => (
        <div>
          <SummaryCard
            metrics={[
              { label: "Delivered + Returned Base", value: res.summary?.baseCount },
              { label: "Return Count", value: res.summary?.returnCount, color: "#B3541E" },
              { label: "Return Rate", value: res.summary?.overallReturnRate, formatter: "pct", color: res.summary?.overallReturnRate > 20 ? "#B3541E" : "#2E6E4E" },
            ]}
          />
          {res.escalations?.length > 0 && (
            <div className="info-box info-warn">
              <strong>Escalation flag:</strong> {res.escalations.map((e) => `${e.level} "${e.name}" (${e.returnRate}%)`).join(", ")}
            </div>
          )}
          <div className="chart-grid">
            <DonutChart
              title="Return Reasons — Share"
              data={res.reasonBreakdown}
              labelKey="reason"
              valueKey="count"
              valueFormatter={count}
            />
            <BarChart
              title="Return Rate by City"
              subtitle="-% ; red = escalation flag"
              data={res.cityBreakdown}
              labelKey="name"
              valueKey="returnRate"
              valueFormatter={percent}
              colorFor={(r) => (r.escalate ? "#C0392B" : "#B3541E")}
            />
          </div>
          <div className="chart-grid">
            <BarChart
              title="Return Rate by Courier"
              subtitle="-% ; red = escalation flag"
              data={res.courierBreakdown}
              labelKey="name"
              valueKey="returnRate"
              valueFormatter={percent}
              colorFor={(r) => (r.escalate ? "#C0392B" : "#1F3A5F")}
            />
            <BarChart
              title="Return Load by Courier"
              subtitle="returned units"
              data={res.courierBreakdown}
              labelKey="name"
              valueKey="returned"
              color="#2E6E4E"
              valueFormatter={count}
            />
          </div>
          <DataTable title="Return Reason Breakdown (detail)" rows={res.reasonBreakdown} />
          <DataTable title="Return Rate by City (detail)" rows={res.cityBreakdown} />
          <DataTable title="Return Rate by Courier (detail)" rows={res.courierBreakdown} />
          <div className="table-card">
            <h4 className="table-title">Recommendation</h4>
            <p className="recommendation">{res.recommendation}</p>
          </div>
        </div>
      )}
    />
  );
}