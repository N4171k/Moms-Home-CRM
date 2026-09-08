import TaskPage from "../components/TaskPage.jsx";
import SummaryCard from "../components/SummaryCard.jsx";
import DataTable from "../components/DataTable.jsx";
import DonutChart from "../components/charts/DonutChart.jsx";
import LineChart from "../components/charts/LineChart.jsx";
import { cnt } from "../components/charts/fmt.js";
import { endpoints } from "../api/endpoints.js";

export default function NdrTracker() {
  return (
    <TaskPage
      title="NDR Sheet (Non-Delivery Report Tracker)"
      subtitle="NDR shipments grouped by reason, priority-scored so you call the at-risk, high-value ones first"
      sourceFile="delhivery_shipments_raw.csv"
      configKey="ndr"
      endpoint={endpoints.ndr}
      renderResult={(res) => (
        <div>
          <SummaryCard
            metrics={[{ label: "NDR Shipments", value: res.callList?.length, color: "#B3541E" }]}
          />
          <div className="chart-grid">
            <DonutChart
              title="NDR Shipments by Reason"
              data={res.groupedByReason}
              labelKey="reason"
              valueKey="count"
              valueFormatter={cnt}
            />
            <LineChart
              title="Priority Score Curve (0–100)"
              subtitle="call in order — score drops off vs. rank"
              data={res.callList}
              labelKey="awb"
              valueKey="priorityScore"
              color="#B3541E"
              valueFormatter={(v) => Math.round(v)}
            />
          </div>
          <DataTable
            title="Today's Call List (priority-sorted)"
            rows={res.callList}
            columns={["awb", "orderId", "customer", "phone", "city", "attempts", "orderValue", "priorityScore", "reason", "suggestedAction"].map((k) => ({ key: k, label: k }))}
          />
          {res.groupedByReason?.map((g) => (
            <DataTable
              key={g.reason}
              title={`${g.reason} (${g.count})`}
              rows={g.shipments}
              columns={["awb", "orderId", "customer", "phone", "city", "attempts", "orderValue", "priorityScore", "suggestedAction"].map((k) => ({ key: k, label: k }))}
            />
          ))}
        </div>
      )}
    />
  );
}