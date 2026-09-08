import TaskPage from "../components/TaskPage.jsx";
import SummaryCard from "../components/SummaryCard.jsx";
import DataTable from "../components/DataTable.jsx";
import BarChart from "../components/charts/BarChart.jsx";
import DonutChart from "../components/charts/DonutChart.jsx";
import LineChart from "../components/charts/LineChart.jsx";
import { inr, count } from "../components/charts/fmt.js";
import { endpoints } from "../api/endpoints.js";

export default function AbandonedCheckouts() {
  return (
    <TaskPage
      title="Website Abandoned Checkouts Tracker"
      subtitle="Priority list of high-value / good-customer carts, sorted by urgency (recency + value)"
      sourceFile="gokwik_abandoned_checkouts_raw.csv"
      configKey="abandoned"
      endpoint={endpoints.abandoned}
      renderResult={(res) => (
        <div>
          <SummaryCard
            metrics={[
              { label: "Open Checkouts", value: res.summary?.totalOpen },
              { label: "High-Value", value: res.summary?.highValueCount, color: "#7C3AED" },
              { label: "Good Customers", value: res.summary?.goodCustomerCount, color: "#1F3A5F" },
              { label: "Priority Queue", value: res.summary?.priorityCount, color: "#2E6E4E" },
            ]}
          />
          <div className="chart-grid">
            <BarChart
              title="Cart Value — Priority Queue (top 12)"
              subtitle="INR"
              data={res.priorityList}
              labelKey="checkoutId"
              valueKey="cartValue"
              color="#7C3AED"
              valueFormatter={inr}
              maxBars={12}
            />
            <DonutChart
              title="Open Checkouts by Customer Type"
              subtitle="priority + other"
              data={(function () {
                const c = {};
                for (const r of [...(res.priorityList || []), ...(res.otherList || [])]) {
                  c[r.customerType] = (c[r.customerType] || 0) + 1;
                }
                return Object.entries(c).map(([name, count]) => ({ name, count }));
              })()}
              labelKey="name"
              valueKey="count"
              valueFormatter={count}
            />
          </div>
          <LineChart
            title="Urgency Score Curve (0–100)"
            subtitle="priority queue sorted by urgency"
            data={res.priorityList}
            labelKey="checkoutId"
            valueKey="urgencyScore"
            color="#B3541E"
            valueFormatter={(v) => Math.round(v)}
          />
          <DataTable
            title="Priority Queue (call now)"
            rows={res.priorityList}
            columns={[
              { key: "checkoutId", label: "Checkout ID" },
              { key: "customer", label: "Customer" },
              { key: "phone", label: "Phone" },
              { key: "email", label: "Email" },
              { key: "cartValue", label: "Cart Value" },
              { key: "items", label: "Items" },
              { key: "customerType", label: "Customer Type" },
              { key: "historicOrders", label: "Historic Orders" },
              { key: "historicLtv", label: "Historic LTV" },
              { key: "minutesSinceLastActivity", label: "Minutes Since Last Activity" },
              { key: "urgencyScore", label: "Urgency Score" },
              { key: "flaggedReasons", label: "Flagged Reasons" },
            ]}
          />
          <DataTable
            title="Other (non-priority) Abandoned Checkouts"
            rows={res.otherList}
            columns={[
              { key: "checkoutId", label: "Checkout ID" },
              { key: "customer", label: "Customer" },
              { key: "phone", label: "Phone" },
              { key: "email", label: "Email" },
              { key: "cartValue", label: "Cart Value" },
              { key: "items", label: "Items" },
              { key: "customerType", label: "Customer Type" },
              { key: "historicOrders", label: "Historic Orders" },
              { key: "historicLtv", label: "Historic LTV" },
              { key: "minutesSinceLastActivity", label: "Minutes Since Last Activity" },
              { key: "urgencyScore", label: "Urgency Score" },
              { key: "flaggedReasons", label: "Flagged Reasons" },
            ]}
          />
        </div>
      )}
    />
  );
}