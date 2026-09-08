import { useMemo, useState } from "react";
import FileUploader from "./FileUploader.jsx";
import ConfigPanel from "./ConfigPanel.jsx";
import ExportButton from "./ExportButton.jsx";
import { useConfig } from "../context/ConfigContext.jsx";

// Generic wrapper implementing the standard per-task flow:
// upload CSV -> tweak thresholds -> Run -> render <ResultView>.
export default function TaskPage({ title, subtitle, sourceFile, configKey, endpoint, renderResult }) {
  const { config } = useConfig();

  const configSection = useMemo(() => (config ? config[configKey] : null), [config, configKey]);

  const [file, setFile] = useState(null);
  const [override, setOverride] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (!file) {
      setError("Please upload a CSV file first.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await endpoint.run({ file, configOverride: override });
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="task-page">
      <div className="task-header">
        <h2>{title}</h2>
        <p className="task-subtitle">{subtitle}</p>
        <p className="task-source">
          Source file: <code>{sourceFile}</code>
        </p>
      </div>

      <div className="task-actions">
        <FileUploader onFile={setFile} />
        <div className="run-area">
          {configSection && (
            <ConfigPanel taskKey={configKey} configSection={configSection} onChange={setOverride} />
          )}
          <button className="btn btn-primary btn-lg" onClick={run} disabled={loading}>
            {loading ? "Running\u2026" : "Run Analysis"}
          </button>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}
      {result && (
        <div className="task-results">
          <div className="results-actions">
            <ExportButton csv={result.csv} filename={`${configKey}-results.csv`} />
          </div>
          {renderResult(result)}
        </div>
      )}
    </section>
  );
}