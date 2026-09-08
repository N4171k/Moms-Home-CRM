import TaskPage from "../components/TaskPage.jsx";
import SummaryCard from "../components/SummaryCard.jsx";
import DataTable from "../components/DataTable.jsx";
import DonutChart from "../components/charts/DonutChart.jsx";
import BarChart from "../components/charts/BarChart.jsx";
import { inr, count } from "../components/charts/fmt.js";
import { endpoints } from "../api/endpoints.js";

export default function RtoSummary() {
  return (
    <TaskPage
      title="RTO Summary, Reasons & Tracking"
      subtitle="RTO rate, reason breakdown, geo breakdown and high-value/high-risk follow-ups"
      sourceFile="delhivery_shipments_raw.csv"
      configKey="rto"
      endpoint={endpoints.rto}
      renderResult={(res) => (
        <div>
          <SummaryCard
            metrics={[
              { label: "Total Shipments", value: res.summary?.totalShipments },
              { label: "RTO Count", value: res.summary?.rtoCount, color: "#B3541E" },
              { label: "RTO %", value: res.summary?.rtoPercentage, formatter: "pct", color: "#B3541E" },
            ]}
          />
          <div className="chart-grid">
            <DonutChart
              title="RTO Reasons — Share"
              data={res.reasonBreakdown}
              labelKey="reason"
              valueKey="count"
              valueFormatter={count}
            />
            <BarChart
              title="RTO by State"
              subtitle="shipment counts"
              data={res.geoBreakdown?.state}
              labelKey="name"
              valueKey="count"
              color="#B3541E"
              valueFormatter={count}
            />
          </div>
          <div className="chart-grid">
            <BarChart
              title="RTO by City"
              subtitle="shipment counts"
              data={res.geoBreakdown?.city}
              labelKey="name"
              valueKey="count"
              color="#1F3A5F"
              valueFormatter={count}
            />
            <BarChart
              title="Order Value Stuck in RTO per City"
              subtitle="INR"
              data={res.geoBreakdown?.city}
              labelKey="name"
              valueKey="valueStuck"
              color="#7C3AED"
              valueFormatter={inr}
            />
          </div>
          <DataTable title="RTO Reason Breakdown (detail)" rows={res.reasonBreakdown} />
          <DataTable title="RTO by State (detail)" rows={res.geoBreakdown?.state} />
          <DataTable title="RTO by City (detail)" rows={res.geoBreakdown?.city} />
          <DataTable title="Flagged High-Value RTO Orders" rows={res.flaggedHighValue} />
          <DataTable title="High RTO-Risk Customers" rows={res.highRiskCustomers} />
        </div>
      )}
    />
  );
}