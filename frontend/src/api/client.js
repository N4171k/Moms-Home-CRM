// frontend/src/api/client.js
// Thin fetch wrapper around the backend base URL.

const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

async function request(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export async function getConfig(task) {
  const qs = task ? `?task=${encodeURIComponent(task)}` : "";
  return request(`/api/config${qs}`);
}

export async function putConfig(config) {
  return request("/api/config", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(config),
  });
}

// Runs one task endpoint with a CSV file + optional config override + reference date.
export async function runTask(endpoint, { file, configOverride = {}, referenceDate = null }) {
  const form = new FormData();
  form.append("file", file);
  form.append("config", JSON.stringify(configOverride));
  if (referenceDate) form.append("referenceDate", referenceDate.toISOString());

  return request(`/api/${endpoint}`, { method: "POST", body: form });
}

export { BASE };