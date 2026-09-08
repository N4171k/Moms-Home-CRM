import { useState } from "react";
import { useConfig } from "../context/ConfigContext.jsx";
import ConfigPanel from "../components/ConfigPanel.jsx";
import { putConfig } from "../api/client.js";

const SECTIONS = [
  { key: "rto", title: "RTO", desc: "High-value threshold & repeat-RTO risk count" },
  { key: "ndr", title: "NDR", desc: "Priority score weights & reason→action dictionary" },
  { key: "returns", title: "Returns", desc: "Spike multiplier & min sample size" },
  { key: "cancellations", title: "Cancellations", desc: "Alert bands & reason→category map" },
  { key: "powerUsers", title: "Power Users", desc: "Window, segment thresholds & segment rules" },
  { key: "abandoned", title: "Abandoned Checkouts", desc: "Priority definitions & urgency weights" },
];

export default function Settings() {
  const { config, setConfig, loading, loadError } = useConfig();
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  if (loading) return <div className="task-page">Loading configuration\u2026</div>;
  if (loadError) return <div className="task-page error-box">Could not load config: {loadError}</div>;

  const overrideForKey = (key) => drafts[key] || {};

  const saveAll = async () => {
    setSaving(true);
    setSavedMsg("");
    try {
      const allOverrides = Object.keys(drafts)
        .filter((k) => Object.keys(drafts[k] || {}).length)
        .reduce((acc, k) => ({ ...acc, [k]: drafts[k] }), {});
      const base = config || {};
      const res = await putConfig({ ...base, ...allOverrides });
      setConfig(res.config);
      setSavedMsg("Saved. Overrides are held for this session and applied to every run.");
      setDrafts({});
    } catch (e) {
      setSavedMsg(`Save failed: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="task-page">
      <div className="task-header">
        <h2>Settings — Configuration Model</h2>
        <p className="task-subtitle">
          Every threshold, weight and mapping lives in a single config object. Editing here changes execution for this
          session only (no database). The backend stays stateless — you re-send config with each run.
        </p>
        <p className="task-source">
          Source of truth: <code>backend/src/config/defaultConfig.js</code>
        </p>
      </div>

      {savedMsg && <div className={`info-box ${savedMsg.startsWith("Save failed") ? "info-warn" : ""}`}>{savedMsg}</div>}

      {SECTIONS.map((s) => (
        <div className="table-card" key={s.key}>
          <h4 className="table-title">{s.title}</h4>
          <p className="config-desc">{s.desc}</p>
          <ConfigPanel
            taskKey={s.key}
            configSection={config[s.key]}
            onChange={(o) => setDrafts((d) => ({ ...d, [s.key]: o }))}
          />
        </div>
      ))}

      <div className="run-area">
        <button className="btn btn-primary btn-lg" onClick={saveAll} disabled={saving}>
          {saving ? "Saving\u2026" : "Apply to Session"}
        </button>
      </div>
    </section>
  );
}