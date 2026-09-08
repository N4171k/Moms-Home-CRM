// Tags priority/severity/segment values with a colour.
// Tone: green = positive/priority, orange = watch, red = escalation.
export default function FlagBadge({ value, map = {} }) {
  if (value === null || value === undefined || value === "") return null;
  const tone = map[String(value)] || "gray";
  return <span className={`badge badge-${tone}`}>{String(value)}</span>;
}

export const severityMap = {
  high: "red",
  watch: "orange",
  VIP: "purple",
  "At Risk of Churn": "orange",
  "New Repeat Buyer": "blue",
  Active: "green",
  "high_rto_risk": "red",
  "Escalate to Product/Quality": "red",
  "High Value": "purple",
  "Good Customer": "blue",
  Yes: "green",
  No: "gray",
};