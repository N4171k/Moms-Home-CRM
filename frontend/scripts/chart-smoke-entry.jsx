import { renderToStaticMarkup } from "react-dom/server";
import BarChart from "../src/components/charts/BarChart.jsx";
import DonutChart from "../src/components/charts/DonutChart.jsx";
import LineChart from "../src/components/charts/LineChart.jsx";
import DataTable from "../src/components/DataTable.jsx";
import ConfigPanel from "../src/components/ConfigPanel.jsx";

export function renderBar(data, labelKey, valueKey, opts = {}) {
  return renderToStaticMarkup(
    <BarChart title="Bar" data={data} labelKey={labelKey} valueKey={valueKey} {...opts} />
  );
}
export function renderDonut(data, labelKey, valueKey) {
  return renderToStaticMarkup(<DonutChart title="Donut" data={data} labelKey={labelKey} valueKey={valueKey} />);
}
export function renderLine(data, labelKey, valueKey) {
  return renderToStaticMarkup(<LineChart title="Line" data={data} labelKey={labelKey} valueKey={valueKey} />);
}
export function renderTable(data, opts = {}) {
  return renderToStaticMarkup(<DataTable title="Table" rows={data} {...opts} />);
}
export function renderConfigPanel(section, taskKey = "returns") {
  return renderToStaticMarkup(<ConfigPanel taskKey={taskKey} configSection={section} />);
}