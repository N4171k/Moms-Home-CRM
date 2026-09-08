// backend/src/config/mergeConfig.js
//
// Deep-merges a user-supplied partial config (from an API request body or the
// UI settings panel) onto the default configuration. Produces the effective
// config used by a single request run. Never mutates the default object, which
// keeps concurrent serverless invocations safe.

const defaults = require("./defaultConfig");

function isObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

// Recursively merge `user` onto `base`. `base` is never mutated.
function deepMerge(base, user) {
  if (!isObject(base) || !isObject(user)) {
    // If user provides a primitive/array, it replaces the base value entirely.
    return user === undefined ? base : user;
  }
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const key of Object.keys(user)) {
    if (user[key] === undefined) continue;
    out[key] = isObject(base[key]) && isObject(user[key])
      ? deepMerge(base[key], user[key])
      : user[key];
  }
  return out;
}

// Build the effective config for one run from an optional user override object.
function buildEffectiveConfig(userOverride) {
  if (!userOverride || typeof userOverride !== "object" || Array.isArray(userOverride) || !Object.keys(userOverride).length) {
    return defaults;
  }
  return deepMerge(defaults, userOverride);
}

module.exports = { buildEffectiveConfig, deepMerge };
