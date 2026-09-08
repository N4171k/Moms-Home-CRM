// frontend/src/api/endpoints.js
// One function per backend route.

import { runTask, getConfig, putConfig } from "./client.js";

export const endpoints = {
  rto: {
    label: "RTO Summary",
    path: "rto",
    run: (opts) => runTask("rto", opts),
  },
  ndr: {
    label: "NDR Tracker",
    path: "ndr",
    run: (opts) => runTask("ndr", opts),
  },
  returns: {
    label: "Returns Analysis",
    path: "returns",
    run: (opts) => runTask("returns", opts),
  },
  cancellations: {
    label: "Cancellation Audit",
    path: "cancellations",
    run: (opts) => runTask("cancellations", opts),
  },
  powerUsers: {
    label: "Power Users",
    path: "power-users",
    run: (opts) => runTask("power-users", opts),
    needsReferenceDate: true,
  },
  abandoned: {
    label: "Abandoned Checkouts",
    path: "abandoned",
    run: (opts) => runTask("abandoned", opts),
    needsReferenceDate: true,
  },
};

export const taskKeys = Object.keys(endpoints);

export function getTaskConfig(key) {
  return getConfig(key === "config" ? undefined : key);
}

export { putConfig };