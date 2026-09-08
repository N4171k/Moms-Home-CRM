import { useEffect, useState } from "react";
import { describeField } from "./fieldDescriptions.js";

// Generic per-task config editor. Renders every leaf field of the task's config
// section as a typed input (number/boolean/string) inferred from the default
// value, then packages edits into a partial override object sent with the run.
// Each field shows a "?" button with short context from fieldDescriptions.js.
export default function ConfigPanel({ taskKey, configSection, onChange }) {
  const [values, setValues] = useState({});
  const [openTip, setOpenTip] = useState(null);

  // Initialize leaf values when the section changes.
  useEffect(() => {
    if (!configSection) return;
    const leaves = {};
    walk(configSection, "", leaves);
    setValues(leaves);
    setOpenTip(null);
  }, [configSection]);

  useEffect(() => {
    if (!onChange) return;
    // Emit only overrides that differ from defaults so partial config stays lean.
    const override = {};
    const defaults = {};
    if (configSection) walk(configSection, "", defaults);
    for (const [path, val] of Object.entries(values)) {
      const def = defaults[path];
      if (String(val) !== String(def)) {
        setPath(override, path, coerce(val, typeof def));
      }
    }
    onChange(override);
  }, [values, configSection, onChange]);

  if (!configSection) return null;

  const leaves = collectLeaves(configSection);

  return (
    <div className="config-panel">
      {leaves.map((leaf) => {
        const type = typeof leaf.value;
        const val = values[leaf.path];
        const fieldId = `cfg-${taskKey}-${leaf.path}`;
        return (
          <div className="config-field" key={leaf.path}>
            <div className="config-label-row">
              <label className="config-label" htmlFor={fieldId}>
                {leaf.path}
                <span className="config-default">default: {String(leaf.value)}</span>
              </label>
              <button
                type="button"
                className="info-btn"
                aria-label={`What does ${leaf.path} do?`}
                aria-expanded={openTip === leaf.path}
                onClick={() => setOpenTip(openTip === leaf.path ? null : leaf.path)}
              >
                {"?"}
              </button>
            </div>
            {type === "boolean" ? (
              <select
                id={fieldId}
                value={String(!!val)}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [leaf.path]: e.target.value === "true" }))
                }
              >
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            ) : type === "number" ? (
              <input
                id={fieldId}
                type="number"
                inputMode="decimal"
                value={val ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [leaf.path]: e.target.value === "" ? "" : Number(e.target.value) }))}
              />
            ) : (
              <input
                id={fieldId}
                type="text"
                value={val ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [leaf.path]: e.target.value }))}
              />
            )}
            {openTip === leaf.path && (
              <p className="info-tip" role="tooltip">
                {describeField(taskKey, leaf.path)}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Collects leaf fields as [{ path, value }] — skips nested objects/arrays/maps.
function collectLeaves(obj, prefix = "") {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object") {
      if (Array.isArray(v) || k === "segments" || k.endsWith("Map")) continue; // maps/rule lists managed in Settings
      out.push(...collectLeaves(v, path));
    } else {
      out.push({ path, value: v });
    }
  }
  return out;
}

function walk(obj, prefix, target) {
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object") walk(v, path, target);
    else target[path] = v;
  }
}

function coerce(val, type) {
  if (type === "number") return Number(val);
  if (type === "boolean") return val === "true" || val === true;
  return String(val);
}

function setPath(obj, path, val) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur[parts[i]] || (cur[parts[i]] = {});
  }
  cur[parts[parts.length - 1]] = val;
}