/** Shared helpers for customer list data and how it is worded on screen. */

export const RISK_RANK = { high: 3, medium: 2, low: 1 };
export const HIGH_THRESHOLD = 0.7;
export const MEDIUM_THRESHOLD = 0.45;

/** Display currency. The API stores a bare number, so the symbol lives here, in one place. */
export const CURRENCY = { locale: "en-IN", code: "INR" };

export function parseFeatures(c) {
  if (!c || !c.features_json) return {};
  if (typeof c.features_json === "object") return c.features_json;
  try { return JSON.parse(c.features_json); } catch { return {}; }
}

/** Monthly charge if the record has one; null when the data does not include it. */
export function monthlyValue(c) {
  const f = parseFeatures(c);
  if (f.MonthlyCharges === undefined || f.MonthlyCharges === null || f.MonthlyCharges === "") return null;
  const n = Number(f.MonthlyCharges);
  return Number.isFinite(n) ? n : null;
}

/** Same as monthlyValue but falls back to 65 for revenue maths, matching the previous behaviour. */
export function monthlyCharge(c) {
  const v = monthlyValue(c);
  return v === null ? 65.0 : v;
}

export function planOf(c) {
  const f = parseFeatures(c);
  return f.PlanType || null;
}

/** Sort a customer array by a column. Risk sorts by severity, nulls always last. */
export function sortCustomers(list, field, order) {
  const dir = order === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    let x = field === "plan" ? planOf(a) : field === "monthly_value" ? monthlyValue(a) : a[field];
    let y = field === "plan" ? planOf(b) : field === "monthly_value" ? monthlyValue(b) : b[field];
    if (field === "risk_tier") {
      x = RISK_RANK[(x || "").toLowerCase()] || 0;
      y = RISK_RANK[(y || "").toLowerCase()] || 0;
    }
    const xNull = x === null || x === undefined || x === "";
    const yNull = y === null || y === undefined || y === "";
    if (xNull && yNull) return 0;
    if (xNull) return 1;
    if (yNull) return -1;
    if (typeof x === "string") { x = x.toLowerCase(); y = String(y).toLowerCase(); }
    if (x < y) return -1 * dir;
    if (x > y) return 1 * dir;
    return 0;
  });
}

export function pct(n, digits = 0) {
  return `${(n * 100).toFixed(digits)}%`;
}

const currencyFmt = new Intl.NumberFormat(CURRENCY.locale, {
  style: "currency", currency: CURRENCY.code, maximumFractionDigits: 0,
});

export function money(n) {
  return currencyFmt.format(Math.round(n));
}

/** Compact form for large totals, e.g. 12.4K. */
export function moneyCompact(n) {
  const symbol = currencyFmt.format(0).replace(/[\d.,\s]/g, "");
  if (Math.abs(n) >= 100000) return `${symbol}${(n / 100000).toFixed(1)}L`;
  if (Math.abs(n) >= 1000) return `${symbol}${(n / 1000).toFixed(1)}K`;
  return money(n);
}

export function formatDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/* ---- Wording ---- */

export const RISK_LABEL = { high: "High", medium: "Medium", low: "Low" };
export const RISK_TIER_LABEL = { high: "High risk", medium: "Medium risk", low: "Low risk" };

/**
 * Backend statuses are fixed (not_contacted, email_sent, call_scheduled, resolved).
 * These are the labels shown for them.
 */
export const STATUS_OPTIONS = [
  ["not_contacted", "Not contacted"],
  ["email_sent", "Contacted"],
  ["call_scheduled", "Retention in progress"],
  ["resolved", "Retained"],
];

export const STATUS_DETAIL = {
  not_contacted: "No outreach recorded",
  email_sent: "Email sent",
  call_scheduled: "Call scheduled",
  resolved: "Marked as resolved",
};

/** A customer who is high risk and has not been contacted is the one that needs attention. */
export function statusLabel(status, riskTier) {
  if (status === "not_contacted" && (riskTier || "").toLowerCase() === "high") return "Needs attention";
  const found = STATUS_OPTIONS.find(([v]) => v === status);
  return found ? found[1] : status;
}

/** High and medium risk customers whose retention work is not finished. */
export function needsAttention(c) {
  const t = (c.risk_tier || "").toLowerCase();
  return (t === "high" || t === "medium") && c.retention_status !== "resolved";
}

/** Plain-language strength of one factor, relative to the other factors shown. */
export function impactLevel(impact, maxAbs) {
  const share = maxAbs > 0 ? Math.abs(impact) / maxAbs : 0;
  if (share >= 0.6) return "Strong";
  if (share >= 0.3) return "Moderate";
  return "Slight";
}

/** "ContractType_Month-to-Month" -> "Contract type month-to-month"; strips encoder prefixes such as "cat__". */
export function humanizeFeature(name = "") {
  const clean = String(name).replace(/^[a-z]+__/i, "").replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/** One sentence on where the customer stands, built only from the prediction and top factors. */
export function nextStepSummary(prediction, factors = []) {
  const tier = (prediction.risk_tier || "").toLowerCase();
  const p = Math.round(prediction.churn_probability * 100);
  const lead = {
    high: `This customer shows a high likelihood of churn (${p}%). A proactive support follow-up and a personalized retention offer may help reduce the risk.`,
    medium: `This customer shows a moderate likelihood of churn (${p}%). A friendly check-in now may stop the risk from growing.`,
    low: `This customer shows a low likelihood of churn (${p}%). No urgent action is needed; keep the relationship healthy with routine contact.`,
  }[tier] || `Churn likelihood is ${p}%.`;
  const main = factors.find((f) => f.impact > 0);
  return main && tier !== "low" ? `${lead} Main reason: ${main.business_meaning.replace(/\.$/, "")}.` : lead;
}
