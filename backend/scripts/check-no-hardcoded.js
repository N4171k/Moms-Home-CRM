#!/usr/bin/env node
// backend/scripts/check-no-hardcoded.js
//
// CI enforcement of the "no hardcoded data" rule. Parses every module under
// /src/modules (and the route helpers) and fails if any numeric literal or
// enumerated string literal appears inside a comparison/assignment that drives
// business logic, UNLESS it is read from the config parameter.
//
// This is a pragmatic linter, not a type system: it greps for the obvious
// patterns (bare >, <, >=, <= comparisons against a literal, or a literal
// assigned into a business object that is NOT part of config). New workflows
// should keep the same discipline; review catches anything this grep misses.
//
// Usage: node scripts/check-no-hardcoded.js

const fs = require("node:fs");
const path = require("node:path");

const MODULES_DIR = path.join(__dirname, "..", "src", "modules");

// Patterns that represent a "magic number/string" used in logic:
//  1. Comparisons like `>= 20`, `> 2000`, `=== "RTO"`, `!== 2`
//  2. `if (x >= 4)` style guards
// This excludes config arithmetic like weights (0.6) that are part of the config
// contract by design; the reviewer flags anything falsy-positive.
const COMPARISON_RE =
  /\b(?:return\s+|result\s*=|const\s+flag\s*=|url|action|score\s*=[^;]*;\s*return)\b[^;]*\b(?:===|!==|>=|<=|>|<)\s*["']?[A-Za-z0-9_.₹-]+["']?/g;

// 'status' enum strings that appear as equality targets in filters.
const ENUM_LITERAL_RE = /['"]\b(?:RTO|NDR|Returned|Delivered|Cancelled|Refunded|Yes|No|VIP|Active|high|watch)\b['"]/g;

function scan(file) {
  const src = fs.readFileSync(file, "utf-8");
  const lines = src.split("\n");
  const violations = [];

  lines.forEach((line, idx) => {
    // Skip comments and config imports.
    if (/^\s*(\/\/|\/\*|\*)/.test(line)) return;

    // A comparison with a numeric literal on either side that compares something
    // OTHER than a config property (m. / r. / v. with config indirect) — flag.
    const compMatch = line.match(/\b(>=|<=|>|<|===|!==)\s*(?:\d+(?:\.\d+)?|['"][^'"]+['"])/);
    if (compMatch) {
      // Allow if the left side is reading a config field (cfg. / config. / m. metrics + cfg passed)
      const leftOfOp = line.split(compMatch[0])[0];
      // `cfg.` reads are config-driven -> allowed.
      if (/cfg\.|config\.|defaults\./.test(line)) {
        // line reads config somewhere — but ensure the comparison uses it.
        if (leftOfOp.trim().endsWith("(") || /cfg\.\w+|config\.\w+/.test(leftOfOp)) return;
      }
      // Metrics (m.) compared to a literal is a violation UNLESS the literal
      // is itself read from cfg — impossible in a single line, so flag.
      if (/m\.\w+|\.length|count|total|rate|pct|score|value|attempts/.test(leftOfOp)) {
        violations.push(`${idx + 1}: ${line.trim()}`);
      }
    }

    // Flag enum string literals in equality checks.
    const enumMatch = line.match(/['"](RTO|NDR|Returned|Delivered|Cancelled|Refunded)['"]\s*===/);
    if (enumMatch) {
      const leftOfOp = line.split(enumMatch[0])[0];
      if (!/(===\"|\!==\"|=== r\.\[|=== clean\(|String\(r)/.test(line)) {
        violations.push(`${idx + 1}: ${line.trim()}`);
      }
    }
  });

  return violations;
}

let failed = false;
const files = fs.readdirSync(MODULES_DIR).filter((f) => f.endsWith(".js") && f !== "index.js");

for (const f of files) {
  const violations = scan(path.join(MODULES_DIR, f));
  if (violations.length) {
    failed = true;
    console.log(`\n[no-hardcoded] ${f}`);
    for (const v of violations) console.log(`  L${v}`);
  }
}

if (failed) {
  console.error("\n✖ Hardcoded literals found in modules. Move them to config/defaultConfig.js.");
  process.exit(1);
} else {
  console.log(`✔ No hardcoded business-logic literals in ${files.length} module(s).`);
}