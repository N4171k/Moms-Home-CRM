const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType, LevelFormat, PageBreak,
  Header, Footer, PageNumber, NumberFormat, convertInchesToTwip
} = require("docx");

const COLORS = {
  primary: "1F3A5F",
  accent: "2E6E4E",
  warn: "B3541E",
  light: "F2F5F7",
  gray: "6B7280",
  border: "D0D5DD",
};

const FONT = "Calibri";
const MONO = "Consolas";

function H1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 400, after: 200 },
    border: { bottom: { color: COLORS.primary, space: 4, style: BorderStyle.SINGLE, size: 6 } },
    children: [new TextRun({ text, bold: true, color: COLORS.primary, size: 30, font: FONT })],
  });
}
function H2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 150 },
    children: [new TextRun({ text, bold: true, color: COLORS.primary, size: 24, font: FONT })],
  });
}
function H3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 220, after: 100 },
    children: [new TextRun({ text, bold: true, color: COLORS.accent, size: 21, font: FONT })],
  });
}
function P(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 160, line: 276 },
    children: [new TextRun({ text, size: 21, font: FONT, ...opts })],
  });
}
function PMixed(runs, opts = {}) {
  return new Paragraph({ spacing: { after: 160, line: 276 }, ...opts, children: runs });
}
function bold(text) { return new TextRun({ text, bold: true, size: 21, font: FONT }); }
function reg(text) { return new TextRun({ text, size: 21, font: FONT }); }
function code(text) { return new TextRun({ text, font: MONO, size: 20, color: COLORS.accent }); }

function bullets(items, level = 0) {
  return items.map((item) => new Paragraph({
    numbering: { reference: "bullet-list", level },
    spacing: { after: 80 },
    children: typeof item === "string" ? [new TextRun({ text: item, size: 21, font: FONT })] : item,
  }));
}
function numbered(items) {
  return items.map((item) => new Paragraph({
    numbering: { reference: "numbered-list", level: 0 },
    spacing: { after: 80 },
    children: [new TextRun({ text: item, size: 21, font: FONT })],
  }));
}

function cell(text, { header = false, width, shade, align } = {}) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.DXA } : undefined,
    shading: shade ? { type: ShadingType.CLEAR, fill: shade } : (header ? { type: ShadingType.CLEAR, fill: COLORS.primary } : undefined),
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [new Paragraph({
      alignment: align || AlignmentType.LEFT,
      children: [new TextRun({
        text, bold: header, size: header ? 19 : 19, font: FONT,
        color: header ? "FFFFFF" : "1A1A1A",
      })],
    })],
  });
}

function table(headerRow, rows, colWidths) {
  const totalWidth = colWidths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: totalWidth, type: WidthType.DXA },
    columnWidths: colWidths,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
      left: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
      right: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
    },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headerRow.map((h, i) => cell(h, { header: true, width: colWidths[i] })),
      }),
      ...rows.map((r, ri) => new TableRow({
        children: r.map((c, i) => cell(c, { width: colWidths[i], shade: ri % 2 === 1 ? COLORS.light : undefined })),
      })),
    ],
  });
}

function codeBlock(lines) {
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, fill: "0F1B2D" },
    border: {
      top: { style: BorderStyle.SINGLE, size: 2, color: "0F1B2D" },
      bottom: { style: BorderStyle.SINGLE, size: 2, color: "0F1B2D" },
      left: { style: BorderStyle.SINGLE, size: 2, color: "0F1B2D" },
      right: { style: BorderStyle.SINGLE, size: 2, color: "0F1B2D" },
    },
    spacing: { before: 100, after: 200 },
    children: lines.flatMap((l, i) => [
      ...(i > 0 ? [new TextRun({ break: 1 })] : []),
      new TextRun({ text: l, font: MONO, size: 18, color: "D7E3F4" }),
    ]),
  });
}

function calloutBox(title, text, color = COLORS.accent) {
  return new Table({
    width: { size: 9350, type: WidthType.DXA },
    columnWidths: [9350],
    rows: [
      new TableRow({
        children: [new TableCell({
          shading: { type: ShadingType.CLEAR, fill: "F5FAF7" },
          margins: { top: 140, bottom: 140, left: 180, right: 180 },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 6, color }, bottom: { style: BorderStyle.SINGLE, size: 6, color },
            left: { style: BorderStyle.SINGLE, size: 24, color }, right: { style: BorderStyle.SINGLE, size: 6, color },
          },
          children: [
            new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: title, bold: true, color, size: 20, font: FONT })] }),
            new Paragraph({ children: [new TextRun({ text, size: 20, font: FONT })] }),
          ],
        })],
      }),
    ],
  });
}

function spacer(h = 100) { return new Paragraph({ spacing: { after: h }, children: [] }); }

const children = [];

children.push(
  new Paragraph({ spacing: { before: 1800, after: 100 }, alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "Product Requirements Document", bold: true, size: 44, color: COLORS.primary, font: FONT })] }),
  new Paragraph({ spacing: { after: 300 }, alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "CRM Ops Automation Suite — RTO, NDR, Returns, Cancellations, Power Users & Abandoned Checkout Recovery", size: 26, color: COLORS.accent, font: FONT })] }),
  new Paragraph({ spacing: { after: 60 }, alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "React + Node.js — Config-Driven, Stateless, Dual-Deployment on Vercel", italics: true, size: 21, color: COLORS.gray, font: FONT })] }),
  new Paragraph({ spacing: { before: 400, after: 20 }, alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "Version 1.0", size: 20, font: FONT, color: COLORS.gray })] }),
  new Paragraph({ spacing: { after: 20 }, alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "Prepared for: CRM / Ops Automation Assignment", size: 20, font: FONT, color: COLORS.gray })] }),
  new Paragraph({ spacing: { after: 20 }, alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "Document Owner: Product & Engineering", size: 20, font: FONT, color: COLORS.gray })] }),
  new Paragraph({ pageBreakBefore: true, children: [] })
);

children.push(H1("Document Control & Contents"));
children.push(table(
  ["#", "Section", "Purpose"],
  [
    ["1", "Executive Summary", "Problem, approach, and outcome in brief"],
    ["2", "Goals, Non-Goals & Hard Constraints", "What must (and must not) be true of the build"],
    ["3", "Users & Personas", "Who uses the system and how"],
    ["4", "Source Data & Schemas", "Exact columns from the 3 sample files, as-is"],
    ["5", "Functional Requirements (Tasks 1–6)", "Per-task logic, inputs, outputs, config"],
    ["6", "System Architecture", "Frontend/backend split, data flow, folder structure"],
    ["7", "API Specification", "Every backend endpoint, request/response shape"],
    ["8", "Configuration Model", "How thresholds/segments are made non-hardcoded"],
    ["9", "Deployment Architecture (Vercel)", "Two independently deployed projects"],
    ["10", "Non-Functional Requirements", "Performance, security, error handling"],
    ["11", "Automation Roadmap", "Path from CSV upload to live API/webhook feeds"],
    ["12", "Assumptions & Risks", "What we assumed, what could break"],
    ["13", "Delivery Plan", "Build sequence and acceptance criteria"],
  ],
  [700, 3600, 5050]
));
children.push(spacer(200));
children.push(new Paragraph({ pageBreakBefore: true, children: [] }));

children.push(H1("1. Executive Summary"));
children.push(P("Six CRM/ops workflows currently run as manual spreadsheet exercises against exports from Delhivery (shipments), Shopify (orders) and GoKwik (abandoned checkouts): RTO summarisation, NDR triage, return-reason analysis, cancellation-pattern detection, power-user/retention segmentation, and abandoned-checkout prioritisation."));
children.push(P("This PRD specifies a single web application — a React frontend and a Node.js/Express backend, deployed as two independent Vercel projects — that replaces all six manual processes. The user uploads a raw CSV export, the backend computes the required summaries in-memory and returns structured JSON, and the frontend renders the results as tables/charts and offers a one-click CSV/Excel download. No values used for classification (RTO reason buckets, \"high value\" cart thresholds, VIP segment rules, cancellation alert thresholds, etc.) are hardcoded in source; they live in a single editable configuration object with sensible defaults, exposed through a settings panel in the UI and overridable via environment variables or API request body."));
children.push(P("Because there is no database and no email service in scope, every request is stateless: file in, JSON/CSV out. Persistence of \"who to call today\" state is left to the CRM/WhatsApp tool the output feeds into (see Section 11)."));

children.push(H1("2. Goals, Non-Goals & Hard Constraints"));
children.push(H2("2.1 Goals"));
children.push(...bullets([
  "Automate all 6 workflows (RTO summary, NDR tracker, Returns analysis, Cancellation audit, Power Users segmentation, Abandoned Checkout tracker) from raw CSV exports.",
  "Every classification rule, threshold and segment definition is user-configurable at runtime — never baked into logic.",
  "One codebase, two deployable units: a React SPA and a Node/Express API, each with its own package.json, its own dev server, and its own Vercel project.",
  "Zero external persistence: no database, no queue, no email/SMS provider is required for the MVP. Files are processed in request memory only.",
  "Every deliverable (per-task summary, flagged list, priority queue) is downloadable as CSV directly from the browser.",
]));
children.push(H2("2.2 Non-Goals (explicitly out of scope for this build)"));
children.push(...bullets([
  "No database, ORM, or persistent storage layer of any kind (no Postgres/Mongo/Redis/S3).",
  "No transactional email, SMS or WhatsApp sending — the system only produces the *list* and the *message copy suggestion*; dispatch is a Section 11 roadmap item, not part of this build.",
  "No authentication/RBAC system in the MVP (see Section 10 for a documented upgrade path).",
  "No scheduling engine running inside the app for the MVP — the daily/weekly/monthly cadence described per task is a documented automation design (Section 11), not a running cron in v1, since it depends on live Delhivery/Shopify/GoKwik API credentials the org hasn't provisioned yet.",
]));
children.push(H2("2.3 Hard Constraints (from the brief)"));
children.push(calloutBox("Non-negotiable constraints",
  "No hardcoded data — every threshold, reason-category mapping, or segment rule must be defined in configuration, not in code. React + Node stack. No database. No mail service. Deployable on Vercel. Frontend and backend must run — and deploy — as two separate services.",
  COLORS.warn));

children.push(H1("3. Users & Personas"));
children.push(table(
  ["Persona", "Goal", "Primary Screens"],
  [
    ["CRM Executive", "Knows exactly who to call today for NDR/RTO/abandoned-cart recovery, in priority order", "NDR Tracker, Abandoned Checkout Tracker"],
    ["Ops / Logistics Lead", "Understands RTO and return drivers by reason, city and courier to fix root causes", "RTO Summary, Returns Analysis"],
    ["D2C Marketing Manager", "Finds high-LTV and at-risk customers for retention campaigns", "Power Users"],
    ["Founder / Ops Head", "Monthly view of cancellation patterns and whether any single reason signals a systemic issue (payment gateway, stock)", "Cancellation Audit"],
  ],
  [2600, 3800, 2950]
));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("4. Source Data & Schemas"));
children.push(P("These are the exact column headers found in the three sample files provided. The backend's CSV parser reads headers dynamically (does not assume column order) and validates the presence of required columns per task before running — it never assumes or invents fields that aren't in the file."));

children.push(H2("4.1 delhivery_shipments_raw.csv — feeds Tasks 1, 2, 3"));
children.push(table(
  ["Column", "Type", "Used by"],
  [
    ["AWB Number", "string (unique)", "Row identity"],
    ["Order ID", "string", "Join key / display"],
    ["Customer Name", "string", "Display, RTO-risk grouping"],
    ["Phone", "string", "Display, customer grouping"],
    ["City / State / Pincode", "string / string / string", "Task 1 geo breakdown"],
    ["Order Date / Pickup Date / Expected Delivery Date", "date", "Aging / SLA calculations"],
    ["Current Status", "enum: Delivered, RTO, NDR, In Transit, Returned", "Filters for Tasks 1–3"],
    ["Delivery Attempts", "integer", "Task 2 priority score"],
    ["NDR Reason", "string, populated only when status = NDR", "Task 2 grouping"],
    ["RTO Reason", "string, populated only when status = RTO", "Task 1 reason breakdown"],
    ["Return Reason", "string, populated only when status = Returned", "Task 3 reason breakdown"],
    ["Payment Mode", "enum: Prepaid, COD", "Cross-cut filter"],
    ["Order Value (INR)", "decimal", "High-value flag, priority score"],
    ["Courier Partner", "string", "Cross-cut filter"],
    ["Last Update Date", "date", "Recency / \"today's\"/\"this week's\" filters"],
  ],
  [3000, 3300, 3050]
));

children.push(H2("4.2 shopify_orders_raw.csv — feeds Task 4, Task 5"));
children.push(table(
  ["Column", "Type", "Used by"],
  [
    ["Order ID", "string (unique)", "Row identity"],
    ["Customer Name / Customer Email / Customer Phone", "string", "Task 5 customer grouping key (email preferred, phone fallback)"],
    ["Order Date", "date", "Task 5 recency/LTV window"],
    ["Product Category", "string", "Segment context"],
    ["Order Value (INR)", "decimal", "LTV/AOV, cancellation-value context"],
    ["Payment Method", "string", "Cross-cut filter"],
    ["Order Status", "enum: Fulfilled, Cancelled, Refunded", "Task 4 filter; Task 5 excludes Cancelled from LTV"],
    ["Cancellation Reason", "string, populated only when status = Cancelled/Refunded", "Task 4 reason breakdown"],
  ],
  [3400, 3300, 2650]
));

children.push(H2("4.3 gokwik_abandoned_checkouts_raw.csv — feeds Task 6"));
children.push(table(
  ["Column", "Type", "Used by"],
  [
    ["Checkout ID", "string (unique)", "Row identity"],
    ["Customer Name / Email / Phone", "string", "Display, outreach contact"],
    ["Cart Value (INR)", "decimal", "High-value filter"],
    ["Number of Items", "integer", "Context"],
    ["Checkout Started At / Last Activity At", "datetime", "Recency sort, urgency score"],
    ["Customer Type", "enum: New, Returning", "\"Good customer\" rule input"],
    ["Historic Order Count / Historic LTV (INR)", "integer / decimal", "\"Good customer\" rule input"],
    ["Checkout Recovered", "enum: Yes, No", "Excludes already-recovered carts from the priority list"],
  ],
  [3300, 3300, 2750]
));

children.push(calloutBox("Schema resilience",
  "The parser matches columns by header name (case/whitespace-normalised), so a real Delhivery/Shopify/GoKwik export with extra or reordered columns still works. Missing a column that a task strictly needs produces a clear validation error in the API response rather than a silent miscalculation.",
  COLORS.accent));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("5. Functional Requirements — Tasks 1 to 6"));
children.push(P("Each task below is a distinct backend \"module\" (a pure function: rows in, structured result out) and a corresponding frontend page. All numeric thresholds shown as examples (₹2,000, 2 RTOs, 20%, etc.) are the shipped *defaults* inside the configuration object described in Section 8 — every one of them is editable from the Settings screen or via the API request body, never hardcoded in the calculation logic."));

function taskHeader(n, title, source) {
  children.push(H2(`5.${n} Task ${n} — ${title}`));
  children.push(PMixed([bold("Source file: "), reg(source)]));
}

taskHeader(1, "RTO Summary, Reasons & Tracking", "delhivery_shipments_raw.csv");
children.push(H3("Processing logic"));
children.push(...numbered([
  "Filter rows where Current Status = \"RTO\".",
  "Compute total RTO count and RTO % = RTO count ÷ total shipment rows.",
  "Group RTO rows by RTO Reason → count and % of RTO total (not of grand total).",
  "Group RTO rows by City and by State → count, % of RTO total, and total value stuck in RTO.",
  "Flag rows where Order Value (INR) > config.rto.highValueThreshold (default ₹2,000) as \"needs priority follow-up\".",
  "Bonus: group all shipment rows (regardless of status) by a customer key (Phone, falling back to Customer Name) and count historical RTOs per customer; flag any customer with count ≥ config.rto.riskRepeatCount (default 2) as \"high RTO risk\".",
]));
children.push(H3("Output"));
children.push(...bullets([
  "Summary card: total shipments, RTO count, RTO %.",
  "Table: RTO Reason | Count | % of RTO.",
  "Table: City/State | Count | % of RTO | Value stuck.",
  "Table: Flagged high-value RTO orders, sorted by Order Value descending.",
  "Bonus table: Customer | Phone | Historic RTO Count | Risk Flag.",
  "CSV export bundles all four tables as separate sheets/sections.",
]));
children.push(calloutBox("How this runs automatically once connected to the real Delhivery account",
  "Delhivery exposes a Track/Shipment API and also supports scheduled report exports to an SFTP/email drop. In production this module would be triggered by a Vercel Cron Job (see Section 11) hitting a `/api/rto/run` endpoint once daily; the endpoint would call the Delhivery API for the prior day's shipments instead of accepting a manual file upload, run the identical pure calculation functions, and push the resulting JSON to whatever downstream channel the team wants (Slack/CRM webhook) — no code in the calculation layer changes, only the data-acquisition step at the top of the pipeline.",
  COLORS.accent));

taskHeader(2, "NDR Sheet (Non-Delivery Report Tracker)", "delhivery_shipments_raw.csv");
children.push(H3("Processing logic"));
children.push(...numbered([
  "Filter rows where Current Status = \"NDR\".",
  "Optionally restrict to \"today\" or \"this week\" using Last Update Date against the request's reference date (defaults to server \"now\", overridable in the request for demo/testing with static sample data).",
  "Group by NDR Reason → count, and list of shipments per reason.",
  "Compute a priority_score per shipment = (Delivery Attempts × config.ndr.attemptWeight) + (normalised Order Value × config.ndr.valueWeight). Both weights are configurable; default weighting favours attempts (closer to auto-RTO) slightly over value.",
  "Sort each reason group by priority_score descending, so the team calls the highest-risk-of-going-RTO, highest-value shipments first.",
  "Map each NDR Reason to a suggested_action string using a configurable reason→action dictionary (not an if/else chain) — e.g. \"Address incomplete/incorrect\" → \"Send SMS/WhatsApp asking customer to confirm/share pin-accurate address\"; unmapped/new reasons fall back to a generic \"Call customer to confirm delivery details\" action rather than erroring.",
]));
children.push(H3("Output"));
children.push(...bullets([
  "NDR shipments grouped by reason, each group sorted by priority score, showing AWB, Order ID, Customer, Phone, City, Attempts, Order Value, Priority Score, Suggested Action.",
  "A single flattened \"Today's Call List\" sorted purely by priority score, for teams that want one queue rather than reason buckets.",
]));
children.push(calloutBox("Path to automatic WhatsApp/SMS instead of a manual call",
  "Once an NDR record is scored, the same JSON row already contains phone number, reason and suggested action text. A webhook step (e.g. to Gupshup/Interakt/Twilio WhatsApp Business API — no such provider is wired up in this MVP per the \"no mail/SMS service\" constraint) would receive that row and fire a templated WhatsApp message automatically instead of a human dialling; the module's only job is to produce the row and the message text, which it already does.",
  COLORS.accent));

taskHeader(3, "Return Sheet — Return Reason & Pattern Analysis", "delhivery_shipments_raw.csv");
children.push(H3("Processing logic"));
children.push(...numbered([
  "Delivered-or-returned base = rows where Current Status is \"Delivered\" or \"Returned\" (the universe a return rate is measured against).",
  "Return count and % = Returned rows ÷ delivered-or-returned base.",
  "Group by Return Reason → count and % of returns.",
  "Group by City and by Courier Partner → return rate for that slice = returns in slice ÷ (delivered+returned) in that slice.",
  "Anomaly flag: for any City or Reason whose return rate exceeds the overall average return rate by more than config.returns.spikeMultiplier (default 1.5×) AND has at least config.returns.minSampleSize rows (default 5, to avoid flagging noise from tiny samples), mark it \"Escalate to Product/Quality\".",
]));
children.push(H3("Output"));
children.push(...bullets([
  "Return Reason | Count | % of returns.",
  "City/Courier | Return Rate | Sample Size | Escalation Flag.",
  "A short auto-generated written recommendation paragraph assembled from the flagged rows (e.g. naming the top spiking city/reason and suggesting the likely root-cause category — product, sizing, or courier-handling — based on which reason dominates that slice).",
]));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
taskHeader(4, "Cross-Checking Order Cancellations", "shopify_orders_raw.csv");
children.push(H3("Processing logic"));
children.push(...numbered([
  "Cancelled universe = rows where Order Status is \"Cancelled\" or \"Refunded\".",
  "Cancellation rate (overall) = cancelled universe ÷ total order rows.",
  "Group by Cancellation Reason → count and % of the cancelled universe.",
  "Alert logic: for each reason, if its % of the cancelled universe ≥ config.cancellations.alertThresholdPct (default 20%), raise an alert of severity \"high\"; a second, lower configurable band (default 10%) raises severity \"watch\". Thresholds and band count are both configurable, not fixed to exactly two levels.",
  "Reasons are additionally tagged with a category (Payment, Stock, Customer-initiated, Logistics, Other) via a configurable reason→category map, so the monthly report can say \"Payment issues are driving X% of cancellations\" without a hardcoded keyword list buried in logic.",
]));
children.push(H3("Output"));
children.push(...bullets([
  "Overall cancellation rate and count.",
  "Cancellation Reason | Count | % of cancellations | Category | Alert Severity.",
  "List of active alerts (reason, %, threshold breached).",
]));
children.push(calloutBox("Auto-run monthly and notify the team",
  "A Vercel Cron Job would call `/api/cancellations/run` on the 1st of each month, which would call the Shopify Admin API for the prior month's orders (replacing the manual CSV upload) and run the same calculation module. Since no mail service is in scope here, the summary would be pushed to a Slack Incoming Webhook URL (a single HTTPS POST, not a new service to run/maintain) or the team's CRM webhook — either is a one-line addition to the cron handler, not a change to the analysis logic.",
  COLORS.accent));

taskHeader(5, "Retention Marketing — Power Users", "shopify_orders_raw.csv");
children.push(H3("Processing logic"));
children.push(...numbered([
  "Window = orders with Order Date within config.powerUsers.windowMonths of the reference date (default 6 months).",
  "Exclude Cancelled orders from spend/LTV math (Refunded is configurable — default: excluded from LTV, but counted toward order count so churned-refund customers are still visible).",
  "Group by customer key (Customer Email, falling back to Customer Phone when email is blank) within the window: Total Orders, Total Spend (LTV), Average Order Value = LTV ÷ Total Orders, Days Since Last Order = reference date − max(Order Date).",
  "Segment label is derived by evaluating configurable rule sets in priority order against the four metrics above, e.g. default rules: VIP = Total Orders ≥ config.vipMinOrders (default 4) AND LTV ≥ config.vipMinLTV (default ₹15,000); At Risk of Churn = Days Since Last Order ≥ config.atRiskDays (default 60) AND Total Orders ≥ 2; New Repeat Buyer = Total Orders = 2 AND Days Since Last Order < config.atRiskDays; everyone else = Active. Because this is a rule list evaluated in order against a config object, the marketing team can redefine \"VIP\" without touching code.",
]));
children.push(H3("Output"));
children.push(...bullets([
  "Ranked table: Customer | Total Orders | LTV | AOV | Days Since Last Order | Segment, sorted by LTV descending by default (sortable by any column in the UI).",
  "Suggested retention action per segment via a configurable segment→action map, e.g. VIP → \"Early access / loyalty perk\", At Risk of Churn → \"Win-back discount code\", New Repeat Buyer → \"Nurture with category recommendation\".",
]));
children.push(calloutBox("Bonus — configurable segmentation",
  "All thresholds in this task (vipMinOrders, vipMinLTV, atRiskDays, windowMonths, and the rule list itself) live in the single config object described in Section 8, editable from a Settings panel in the UI or passed directly in the API request body. Nothing about \"what counts as VIP\" is an if/else literal in the codebase.",
  COLORS.accent));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
taskHeader(6, "Website Abandoned Checkouts Tracker", "gokwik_abandoned_checkouts_raw.csv");
children.push(H3("Processing logic"));
children.push(...numbered([
  "Exclude rows where Checkout Recovered = \"Yes\" (already converted — nothing to chase).",
  "Definition — \"high value\" cart: Cart Value (INR) ≥ config.abandoned.highValueThreshold (default ₹3,000).",
  "Definition — \"good customer\": Customer Type = \"Returning\" AND Historic Order Count ≥ config.abandoned.goodCustomerMinOrders (default 1) — i.e., any returning customer with at least one prior order, OR Historic LTV (INR) ≥ config.abandoned.goodCustomerMinLTV (default ₹5,000) regardless of type, so a high-LTV \"New\"-labelled record (edge case) still qualifies.",
  "Priority = rows that are high-value OR good-customer (configurable to require AND instead, per config.abandoned.requireBoth).",
  "Urgency score = weighted combination of recency (time since Last Activity At — more recent = more urgent) and Cart Value, weights configurable exactly as in Task 2's priority score.",
  "Sort output by urgency score descending (most recent + highest value first, per the brief).",
]));
children.push(H3("Output"));
children.push(...bullets([
  "Priority list: Checkout ID | Customer | Phone/Email | Cart Value | Items | Customer Type | Historic Orders | Historic LTV | Minutes/Hours Since Last Activity | Urgency Score | Reason Flagged (High Value / Good Customer / Both).",
  "Secondary table of all non-priority abandoned checkouts, for visibility without cluttering the actionable list.",
]));
children.push(calloutBox("Running every few hours, pushed straight to WhatsApp/CRM",
  "GoKwik supports webhooks for checkout events. In production, a webhook receiver (a Node/Express endpoint, no polling needed) would receive each abandonment event in real time, run it through the same priority/urgency function immediately, and — if flagged priority — POST it straight to the CRM's lead-creation API or a WhatsApp Business API send call. A Vercel Cron fallback (every few hours) can additionally reconcile any events the webhook missed by pulling GoKwik's abandoned-checkout list API. Neither path changes the scoring module itself.",
  COLORS.accent));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("6. System Architecture"));
children.push(P("Two independently runnable, independently deployable codebases in one repository: /frontend (React) and /backend (Node/Express). They communicate only over HTTP — the frontend never imports backend code and vice-versa — so each can be started, tested, versioned and deployed to Vercel on its own."));

children.push(H2("6.1 High-Level Diagram"));
children.push(codeBlock([
  "┌────────────────────────────┐        HTTPS (JSON / multipart)        ┌───────────────────────────────┐",
  "│   FRONTEND (Vercel #1)     │ ─────────────────────────────────────▶ │   BACKEND (Vercel #2)         │",
  "│   React 18 + Vite          │                                        │   Node.js + Express            │",
  "│                            │ ◀──────────────────────────────────── │   (Vercel Serverless Fns)      │",
  "│  • Upload widget           │            JSON results / CSV blob     │                                │",
  "│  • Settings / Config panel │                                        │  /api/rto           (Task 1)   │",
  "│  • Per-task result views   │                                        │  /api/ndr            (Task 2)   │",
  "│    (tables, charts, flags) │                                        │  /api/returns        (Task 3)   │",
  "│  • Client-side CSV export  │                                        │  /api/cancellations  (Task 4)   │",
  "│    trigger (downloads the  │                                        │  /api/power-users    (Task 5)   │",
  "│    CSV the backend streams)│                                        │  /api/abandoned      (Task 6)   │",
  "│                            │                                        │  /api/config         (GET/PUT)  │",
  "└────────────────────────────┘                                        └───────────────────────────────┘",
  "        no DB, no auth, no mail service — everything above is stateless per-request compute",
]));

children.push(H2("6.2 Frontend Architecture (React)"));
children.push(H3("Structure"));
children.push(codeBlock([
  "frontend/",
  "  package.json",
  "  vite.config.js",
  "  vercel.json",
  "  .env.example              # VITE_API_BASE_URL=https://<backend>.vercel.app",
  "  src/",
  "    main.jsx",
  "    App.jsx                  # router shell + nav",
  "    api/",
  "      client.js               # thin fetch wrapper, reads VITE_API_BASE_URL",
  "      endpoints.js             # one function per backend route",
  "    context/",
  "      ConfigContext.jsx        # holds current config object, fetched from /api/config",
  "    components/",
  "      FileUploader.jsx         # drag/drop CSV, client-side header preview only",
  "      DataTable.jsx            # generic sortable table used by every task page",
  "      SummaryCard.jsx          # KPI tiles (counts, %, totals)",
  "      FlagBadge.jsx            # priority/severity/segment badges",
  "      ConfigPanel.jsx          # editable threshold form, per task",
  "      ExportButton.jsx         # calls backend's CSV endpoint, triggers browser download",
  "    pages/",
  "      RtoSummary.jsx           # Task 1",
  "      NdrTracker.jsx           # Task 2",
  "      ReturnsAnalysis.jsx      # Task 3",
  "      CancellationAudit.jsx    # Task 4",
  "      PowerUsers.jsx           # Task 5",
  "      AbandonedCheckouts.jsx   # Task 6",
  "      Settings.jsx             # global + per-task config editor",
]));
children.push(H3("Key behaviours"));
children.push(...bullets([
  "Each task page is a self-contained flow: upload CSV → (optional) tweak thresholds in an inline config panel pre-filled with current defaults → \"Run\" button posts file + config to the matching backend endpoint → renders SummaryCard + DataTable(s) from the JSON response.",
  "No data ever touches localStorage/sessionStorage or any client persistence — a fresh upload is required per session, consistent with the no-DB constraint end-to-end.",
  "ExportButton re-sends the last-used file+config to a `/export` variant of the endpoint (or reads a `csv` field already present in the JSON response) and triggers a native browser download — no server-side file storage involved.",
]));

children.push(H2("6.3 Backend Architecture (Node.js + Express)"));
children.push(H3("Structure"));
children.push(codeBlock([
  "backend/",
  "  package.json",
  "  vercel.json                 # routes all /api/* to api/index.js as a serverless function",
  "  .env.example                # ALLOWED_ORIGIN=https://<frontend>.vercel.app",
  "  api/",
  "    index.js                  # Express app entry, exported as Vercel handler",
  "  src/",
  "    app.js                    # Express app: cors, json/multipart middleware, route mounting",
  "    middleware/",
  "      upload.js                 # multer memoryStorage (no disk writes — fits serverless + no-DB)",
  "      errorHandler.js            # uniform error JSON shape",
  "      validateColumns.js         # checks required headers exist before a module runs",
  "    parsers/",
  "      csvParser.js               # papaparse-based buffer -> row objects, header-name normalisation",
  "    config/",
  "      defaultConfig.js           # the ONE place default thresholds live (see Section 8)",
  "      mergeConfig.js             # deep-merges request-supplied overrides onto defaults",
  "    modules/",
  "      rtoSummary.js              # Task 1 pure function(rows, config) -> result",
  "      ndrTracker.js              # Task 2",
  "      returnsAnalysis.js         # Task 3",
  "      cancellationAudit.js       # Task 4",
  "      powerUsers.js              # Task 5",
  "      abandonedCheckouts.js      # Task 6",
  "    utils/",
  "      customerKey.js             # shared \"identify a customer\" logic (email/phone fallback)",
  "      dateMath.js                # shared recency/window calculations",
  "      scoring.js                 # shared weighted-priority-score function (Tasks 2 & 6)",
  "      toCsv.js                   # JSON result -> CSV string (json2csv/papaparse.unparse)",
  "    routes/",
  "      rto.routes.js  ndr.routes.js  returns.routes.js  cancellations.routes.js",
  "      powerUsers.routes.js  abandoned.routes.js  config.routes.js",
]));
children.push(H3("Key behaviours"));
children.push(...bullets([
  "Every module under /src/modules is a pure function: (parsedRows, effectiveConfig) => resultObject. No module reads process.env or a database — this is what makes them independently testable and keeps \"no hardcoded data\" enforceable by code review/lint rule (a small script can grep modules/ for numeric/string literals used in comparisons and fail CI if one appears outside config/defaultConfig.js).",
  "File upload uses multer's memory storage engine — the CSV buffer is parsed and discarded within the same request; nothing is written to disk, which also matches Vercel's ephemeral/read-only filesystem for serverless functions.",
  "CORS is restricted to the deployed frontend origin via an ALLOWED_ORIGIN environment variable, since frontend and backend are different Vercel domains.",
]));

children.push(H2("6.4 Request Lifecycle (example: Task 1 — RTO Summary)"));
children.push(...numbered([
  "User selects delhivery_shipments_raw.csv in the browser and optionally edits the high-value threshold in the inline config panel (defaults pre-filled from GET /api/config).",
  "Frontend sends multipart/form-data POST to POST /api/rto with fields file and config (JSON string of any overrides).",
  "Express route → upload.js (multer) buffers the file → csvParser.js turns it into row objects with normalised headers → validateColumns.js confirms Current Status, RTO Reason, Order Value (INR), City, State are present.",
  "mergeConfig.js deep-merges the request's config JSON onto defaultConfig.js to produce the effective config for this run only (nothing is mutated globally — safe for concurrent serverless invocations).",
  "rtoSummary.js runs the pure calculation and returns a JSON object: { summary, reasonBreakdown, geoBreakdown, flaggedHighValue, highRiskCustomers, csv }.",
  "Express returns 200 with that JSON. Frontend renders SummaryCard + three DataTables from it; ExportButton downloads the pre-built csv string with no second network round-trip.",
]));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("7. API Specification"));
children.push(P("All endpoints are hosted by the backend Vercel project and are namespaced under /api. Every task endpoint accepts the same two-part multipart body (file, config) and returns the same JSON envelope shape: { ok, summary, ...taskSpecificTables, csv, errors }."));
children.push(table(
  ["Method & Path", "Task", "Request Body", "Response (key fields)"],
  [
    ["POST /api/rto", "1 — RTO Summary", "file (Delhivery CSV), config (optional JSON overrides)", "summary, reasonBreakdown[], geoBreakdown[], flaggedHighValue[], highRiskCustomers[], csv"],
    ["POST /api/ndr", "2 — NDR Tracker", "file (Delhivery CSV), config, referenceDate (optional)", "groupedByReason[], callList[] (flattened, priority-sorted), csv"],
    ["POST /api/returns", "3 — Returns Analysis", "file (Delhivery CSV), config", "summary, reasonBreakdown[], geoBreakdown[], escalations[], recommendation, csv"],
    ["POST /api/cancellations", "4 — Cancellation Audit", "file (Shopify CSV), config", "overallRate, reasonBreakdown[], alerts[], csv"],
    ["POST /api/power-users", "5 — Power Users", "file (Shopify CSV), config", "rankedCustomers[], segmentCounts, csv"],
    ["POST /api/abandoned", "6 — Abandoned Checkouts", "file (GoKwik CSV), config", "priorityList[], otherList[], csv"],
    ["GET /api/config", "All", "— (query param ?task= optional)", "the effective default configuration object(s)"],
    ["PUT /api/config", "All (session-scoped)", "partial config JSON", "merged config echoed back — not persisted server-side; the frontend is the source of truth for the session, this endpoint only validates/normalises"],
    ["GET /api/health", "Ops", "—", "{ ok: true, version }"],
  ],
  [2450, 1550, 2650, 2400]
));
children.push(calloutBox("Why PUT /api/config doesn't persist",
  "With no database in scope, config \"editing\" is validated and normalised server-side but held in the frontend's React state / ConfigContext for the session and re-sent with every subsequent task call. This keeps the backend fully stateless while still giving the user a single place to tune thresholds.",
  COLORS.accent));

children.push(H2("7.1 Example — POST /api/rto response (shape)"));
children.push(codeBlock([
  "{",
  "  \"ok\": true,",
  "  \"summary\": { \"totalShipments\": 401, \"rtoCount\": 58, \"rtoPct\": 14.46 },",
  "  \"reasonBreakdown\": [",
  "    { \"reason\": \"Incorrect/incomplete address\", \"count\": 9, \"pctOfRto\": 15.52 },",
  "    { \"reason\": \"COD customer not ready to pay\", \"count\": 8, \"pctOfRto\": 13.79 }",
  "  ],",
  "  \"geoBreakdown\": [",
  "    { \"level\": \"state\", \"name\": \"Rajasthan\", \"count\": 7, \"pctOfRto\": 12.07, \"valueStuck\": 18412.50 }",
  "  ],",
  "  \"flaggedHighValue\": [",
  "    { \"awb\": \"DL100123\", \"orderId\": \"ORD20123\", \"customer\": \"...\", \"orderValue\": 4820.10 }",
  "  ],",
  "  \"highRiskCustomers\": [ { \"customerKey\": \"9181960013\", \"historicRtoCount\": 3, \"flag\": \"high_rto_risk\" } ],",
  "  \"csv\": \"reason,count,pctOfRto\\n...\",",
  "  \"errors\": []",
  "}",
]));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("8. Configuration Model — How \"No Hardcoded Data\" Is Enforced"));
children.push(P("A single source-controlled file, backend/src/config/defaultConfig.js, holds every threshold, weight and mapping used anywhere in the six modules. Nothing else in the codebase is allowed to contain a bare numeric/string comparison that drives business logic — this is a reviewable rule, and the shape below is exhaustive enough that it should never be necessary to add a literal inside a module."));
children.push(codeBlock([
  "// backend/src/config/defaultConfig.js  (illustrative shape — real file is the single source of truth)",
  "module.exports = {",
  "  rto: {",
  "    highValueThreshold: 2000,        // INR — Task 1 priority flag",
  "    riskRepeatCount: 2,              // Task 1 bonus — high RTO risk",
  "  },",
  "  ndr: {",
  "    attemptWeight: 0.6,",
  "    valueWeight: 0.4,",
  "    reasonActionMap: {",
  "      \"Address incomplete/incorrect\": \"Send SMS/WhatsApp to confirm exact address\",",
  "      \"Customer not available\": \"Send WhatsApp to schedule a delivery slot\",",
  "      \"Phone unreachable\": \"Send SMS with alternate contact request\",",
  "      \"COD amount not ready\": \"Send WhatsApp COD reminder with amount due\",",
  "      // ...additional reasons; unmapped reasons use defaultAction below",
  "      defaultAction: \"Call customer to confirm delivery details\",",
  "    },",
  "  },",
  "  returns: { spikeMultiplier: 1.5, minSampleSize: 5 },",
  "  cancellations: {",
  "    alertBands: [ { minPct: 20, severity: \"high\" }, { minPct: 10, severity: \"watch\" } ],",
  "    reasonCategoryMap: {",
  "      \"Payment failed\": \"Payment\", \"Out of stock - cancelled by ops\": \"Stock\",",
  "      \"Duplicate order placed\": \"Customer-initiated\", \"Delayed delivery - lost interest\": \"Logistics\",",
  "      defaultCategory: \"Other\",",
  "    },",
  "  },",
  "  powerUsers: {",
  "    windowMonths: 6, vipMinOrders: 4, vipMinLTV: 15000, atRiskDays: 60,",
  "    segmentActionMap: {",
  "      VIP: \"Early access / loyalty perk\", \"At Risk of Churn\": \"Win-back discount code\",",
  "      \"New Repeat Buyer\": \"Nurture with category recommendation\", Active: \"Standard lifecycle email flow\",",
  "    },",
  "  },",
  "  abandoned: {",
  "    highValueThreshold: 3000, goodCustomerMinOrders: 1, goodCustomerMinLTV: 5000,",
  "    requireBoth: false, recencyWeight: 0.5, valueWeight: 0.5,",
  "  },",
  "};",
]));
children.push(P("Every module signature is (rows, config) => result — the config parameter is mandatory, never optional-with-an-inline-fallback-literal. mergeConfig.js performs a deep merge of any user override from the request body onto this default object before it reaches a module, so the module code itself is 100% free of magic numbers."));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("9. Deployment Architecture (Vercel) — Two Independent Projects"));
children.push(P("Frontend and backend are deployed as two separate Vercel projects, each pointed at its own subfolder of the same (or separate) Git repository. Each has its own build command, its own environment variables, its own domain, and can be redeployed independently without affecting the other."));

children.push(H2("9.1 Frontend Vercel project"));
children.push(table(
  ["Setting", "Value"],
  [
    ["Root Directory", "frontend/"],
    ["Framework Preset", "Vite"],
    ["Build Command", "npm run build"],
    ["Output Directory", "dist"],
    ["Environment Variable", "VITE_API_BASE_URL = https://<backend-project>.vercel.app"],
    ["Local dev command", "cd frontend && npm install && npm run dev  (runs on http://localhost:5173)"],
  ],
  [3100, 6250]
));

children.push(H2("9.2 Backend Vercel project"));
children.push(table(
  ["Setting", "Value"],
  [
    ["Root Directory", "backend/"],
    ["Framework Preset", "Other (Node.js)"],
    ["Entry point", "api/index.js — Express app wrapped for the Vercel Node runtime"],
    ["Environment Variable", "ALLOWED_ORIGIN = https://<frontend-project>.vercel.app"],
    ["Local dev command", "cd backend && npm install && npm run dev  (runs on http://localhost:4000, e.g. via nodemon)"],
  ],
  [3100, 6250]
));

children.push(H3("backend/vercel.json (illustrative)"));
children.push(codeBlock([
  "{",
  "  \"version\": 2,",
  "  \"builds\": [ { \"src\": \"api/index.js\", \"use\": \"@vercel/node\" } ],",
  "  \"routes\": [ { \"src\": \"/api/(.*)\", \"dest\": \"api/index.js\" } ]",
  "}",
]));
children.push(H3("Running both locally, side by side"));
children.push(...bullets([
  "Terminal 1: cd backend && npm install && npm run dev  →  API on :4000",
  "Terminal 2: cd frontend && npm install && npm run dev  →  UI on :5173, calling :4000 via VITE_API_BASE_URL in frontend/.env",
  "No shared node_modules, no shared package.json, no monorepo tool (Turborepo/Nx) required — each folder is a complete, independently publishable Node project, satisfying the \"run separately\" requirement both locally and on Vercel.",
]));
children.push(calloutBox("CORS",
  "Because the two apps live on different Vercel domains, the backend's Express app applies the cors middleware scoped to the ALLOWED_ORIGIN environment variable (with a permissive wildcard only in local development) so browser requests from the deployed frontend are accepted.",
  COLORS.warn));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("10. Non-Functional Requirements"));
children.push(table(
  ["Category", "Requirement"],
  [
    ["Performance", "Each task endpoint must process the provided sample files (150–400 rows) in under 1 second of compute time; the design (single-pass array processing, no nested O(n²) joins beyond small group-bys) comfortably supports low tens of thousands of rows within Vercel's serverless function execution limits."],
    ["Statelessness", "No request may depend on the outcome of a previous request. Every module is a pure function of (rows, config). This is what allows zero database usage."],
    ["Error handling", "Missing required columns, empty files, or unparseable CSVs return HTTP 400 with a specific errors[] array (which column, which row where relevant) — never a silent empty result."],
    ["Security", "File upload size capped (e.g. 10 MB) at the multer layer; only text/csv and .csv extensions accepted; no file is ever written to disk or logged in full (only row counts/timings are logged)."],
    ["Portability", "Because there's no DB, the entire backend can be redeployed to a fresh Vercel project (or run as a plain Node server elsewhere) with zero data-migration concerns."],
    ["Extensibility", "Adding a 7th workflow means adding one module file + one route + one frontend page; it never requires touching the other five modules or any shared schema/migration."],
    ["Auth (future)", "Out of scope for MVP per Section 2.2. Documented upgrade path: a lightweight shared-secret header (API key in an env var) or Vercel's built-in password protection for the frontend project, without introducing a database-backed user system."],
  ],
  [2100, 7200]
));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("11. Automation Roadmap — From Manual Upload to Live Feeds"));
children.push(P("The MVP described above accepts a manually-exported CSV per run — this satisfies the assignment's deliverable (\"working script/workflow\" run on the sample data) without requiring live courier/e-commerce credentials that haven't been provisioned yet. The architecture is deliberately shaped so the upgrade to \"fully automatic\" touches only the data-acquisition step, never the analysis modules:"));
children.push(table(
  ["Task", "Manual (MVP)", "Automated (Roadmap)", "Suggested Trigger"],
  [
    ["1 — RTO", "Upload Delhivery CSV export", "Delhivery Track/Shipment API pull", "Vercel Cron — daily"],
    ["2 — NDR", "Upload Delhivery CSV export", "Same Delhivery API pull, filtered to NDR status", "Vercel Cron — daily / few times a day"],
    ["3 — Returns", "Upload Delhivery CSV export", "Same Delhivery API pull, filtered to Returned status", "Vercel Cron — weekly"],
    ["4 — Cancellations", "Upload Shopify CSV export", "Shopify Admin API (orders.json) pull", "Vercel Cron — monthly"],
    ["5 — Power Users", "Upload Shopify CSV export", "Shopify Admin API pull, rolling window", "Vercel Cron — weekly"],
    ["6 — Abandoned Checkouts", "Upload GoKwik CSV export", "GoKwik webhook (real-time) + API reconciliation", "Webhook + Vercel Cron fallback every few hours"],
  ],
  [2350, 2150, 2900, 1900]
));
children.push(P("Notification dispatch (WhatsApp/SMS/Slack) is explicitly out of scope per the \"no mail service\" constraint, but every module already emits the exact row and message copy a dispatch step would need — plugging in Gupshup/Interakt/Twilio (WhatsApp) or a Slack Incoming Webhook is a single outbound HTTP call added at the end of the cron/webhook handler, not a redesign."));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("12. Assumptions & Risks"));
children.push(H2("12.1 Assumptions"));
children.push(...bullets([
  "The three sample CSVs' column names and enumerated values (e.g. Current Status: Delivered/RTO/NDR/In Transit/Returned) are representative of the real exports; the column-name-matching parser tolerates minor header drift but assumes the same underlying fields exist.",
  "A customer is uniquely identified by phone (Delhivery/GoKwik) or email-with-phone-fallback (Shopify) in the absence of a stable customer ID column in any file.",
  "\"Today\"/\"this week\" filters (Task 2) use Last Update Date as the best available proxy for shipment recency in the sample data.",
]));
children.push(H2("12.2 Risks"));
children.push(table(
  ["Risk", "Mitigation"],
  [
    ["A real export has different column names than the sample", "Header normalisation (case/whitespace-insensitive) + explicit validateColumns error messages rather than silent miscalculation"],
    ["Very large real-world exports exceed serverless memory/time limits", "Modules use single-pass streaming-friendly aggregation; if exports grow beyond tens of thousands of rows, the roadmap item is to move parsing to a streaming CSV reader and/or chunked processing — no architecture change needed, only an implementation swap inside csvParser.js"],
    ["Config edited in the UI is lost on refresh (no persistence by design)", "Acceptable for MVP given the no-DB constraint; documented as a first candidate for a future lightweight persistence layer (e.g. Vercel KV) if the org later approves it"],
    ["Two separate Vercel deployments could drift out of sync (frontend calling stale backend contract)", "Shared, versioned API contract documented in Section 7; both projects log a /api/health version string the frontend can surface if mismatched"],
  ],
  [4300, 5000]
));

children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
children.push(H1("13. Delivery Plan"));
children.push(table(
  ["Phase", "Scope", "Acceptance Criteria"],
  [
    ["1. Backend skeleton", "Express app, CORS, multer upload, CSV parser, defaultConfig.js, /api/health", "POST of any CSV to a stub route returns parsed row count"],
    ["2. Modules 1–3 (Delhivery)", "rtoSummary, ndrTracker, returnsAnalysis + routes", "Running each against delhivery_shipments_raw.csv reproduces the counts in Section 5 by hand-check"],
    ["3. Modules 4–5 (Shopify)", "cancellationAudit, powerUsers + routes", "Running each against shopify_orders_raw.csv reproduces hand-checked totals"],
    ["4. Module 6 (GoKwik)", "abandonedCheckouts + route", "Priority list matches manual definition applied to gokwik_abandoned_checkouts_raw.csv"],
    ["5. Frontend shell", "Vite app, routing, FileUploader, DataTable, SummaryCard, ConfigContext", "Can upload a file and see a raw JSON response rendered as a table for one task"],
    ["6. Frontend task pages ×6 + Settings", "One page per task wired to its endpoint, ConfigPanel per task, ExportButton", "All 6 workflows usable end-to-end from the UI with editable thresholds"],
    ["7. Deployment", "Two Vercel projects, env vars wired, CORS verified cross-domain", "Deployed frontend URL successfully calls deployed backend URL in production"],
  ],
  [2100, 3700, 3500]
));

children.push(spacer(300));
children.push(P("End of document.", { italics: true, color: COLORS.gray }));

Packer.toBuffer(new Document({
  numbering: {
    config: [
      { reference: "bullet-list", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }, { level: 1, format: LevelFormat.BULLET, text: "\u25E6", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 260 } } } }] },
      { reference: "numbered-list", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "CRM Ops Automation Suite \u2014 PRD", size: 16, color: COLORS.gray, font: FONT })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Page ", size: 16, color: COLORS.gray, font: FONT }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: COLORS.gray, font: FONT }), new TextRun({ text: " of ", size: 16, color: COLORS.gray, font: FONT }), new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: COLORS.gray, font: FONT })] })] }) },
    children,
  }],
})).then((buf) => {
  require("fs").writeFileSync("C:\\Users\\Nismo\\Desktop\\MOMS HOME\\task\\PRD_CRM_Ops_Automation.docx", buf);
  console.log("Document written successfully! Total paragraphs/blocks:", children.length);
}).catch((e) => { console.error(e); process.exit(1); });