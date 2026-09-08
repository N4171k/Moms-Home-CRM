import TaskPage from "../components/TaskPage.jsx";
import SummaryCard from "../components/SummaryCard.jsx";
import DataTable from "../components/DataTable.jsx";
import DonutChart from "../components/charts/DonutChart.jsx";
import BarChart from "../components/charts/BarChart.jsx";
import LineChart from "../components/charts/LineChart.jsx";
import { inr, count } from "../components/charts/fmt.js";
import { endpoints } from "../api/endpoints.js";

export default function PowerUsers() {
  return (
    <TaskPage
      title="Retention Marketing — Power Users"
      subtitle="Customer LTV / AOV segmentation with configurable VIP, at-risk and repeat-buyer rules"
      sourceFile="shopify_orders_raw.csv"
      configKey="powerUsers"
      endpoint={endpoints.powerUsers}
      renderResult={(res) => (
        <div>
          <SummaryCard
            metrics={Object.entries(res.segmentCounts || {}).map(([k, v]) => ({
              label: k,
              value: v,
              color: k === "VIP" ? "#7C3AED" : k === "At Risk of Churn" ? "#B3541E" : undefined,
            }))}
          />
          <div className="chart-grid">
            <DonutChart
              title="Customer Segment Split"
              data={Object.entries(res.segmentCounts || {}).map(([name, count]) => ({ name, count }))}
              labelKey="name"
              valueKey="count"
              valueFormatter={count}
              centerLabel={Object.values(res.segmentCounts || {}).reduce((s, n) => s + n, 0)}
            />
            <BarChart
              title="Top Customers by LTV"
              subtitle="INR, top 10"
              data={res.rankedCustomers}
              labelKey="customer"
              valueKey="ltv"
              color="#7C3AED"
              valueFormatter={inr}
              maxBars={10}
            />
          </div>
          <LineChart
            title="LTV Curve (all ranked customers)"
            subtitle="Sri Lanka-shaped retention view — few power users carry most LTV"
            data={res.rankedCustomers}
            labelKey="customer"
            valueKey="ltv"
            color="#2E6E4E"
            valueFormatter={inr}
          />
          <DataTable
            title="Ranked Customers (by LTV, detail)"
            rows={res.rankedCustomers}
            columns={[
              { key: "customer", label: "Customer" },
              { key: "email", label: "Email" },
              { key: "phone", label: "Phone" },
              { key: "totalOrders", label: "Total Orders" },
              { key: "ltv", label: "Lifetime Value (LTV)" },
              { key: "aov", label: "Average Order Value" },
              { key: "daysSinceLastOrder", label: "Days Since Last Order" },
              { key: "segment", label: "Segment" },
              { key: "suggestedAction", label: "Suggested Action" },
            ]}
          />
        </div>
      )}
    />
  );
}