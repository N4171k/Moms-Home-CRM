import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getConfig, putConfig as putConfigApi } from "../api/client.js";

const ConfigContext = createContext(null);

// Holds the current config object fetched from GET /api/config.
// "Editing" config keeps it in React state for the session; it is re-sent with
// every task call so the backend stays stateless. Nothing is persisted.
export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    getConfig()
      .then((res) => setConfig(res.config))
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Deep-merge a partial update and validate via the backend (no persistence).
  const updateConfig = useMemo(
    () => async (partial) => {
      const merged = { ...config, ...partial };
      const res = await putConfigApi(merged);
      setConfig(res.config);
      return res.config;
    },
    [config]
  );

  const value = useMemo(
    () => ({ config, setConfig, updateConfig, loading, loadError }),
    [config, updateConfig, loading, loadError]
  );

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error("useConfig must be used within <ConfigProvider>");
  return ctx;
}