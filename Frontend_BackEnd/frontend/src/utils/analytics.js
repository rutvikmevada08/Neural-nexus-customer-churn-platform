import { monthlyCharge, parseFeatures } from "./customers";

/** Portfolio figures for the Risk insights page, derived only from the customer list. */
export function computeAnalytics(customers) {
  const total = customers.length;
  if (total === 0) return null;

  const byTier = (t) => customers.filter((c) => c.risk_tier?.toLowerCase() === t);
  const high = byTier("high");
  const highCount = high.length;
  const medCount = byTier("medium").length;
  const lowCount = byTier("low").length;

  const avgProb = customers.reduce((a, c) => a + (c.churn_probability || 0), 0) / total;
  const avgMonthlyBill = customers.reduce((a, c) => a + monthlyCharge(c), 0) / total;
  const atRiskRevenue = high.reduce((a, c) => a + monthlyCharge(c) * (c.churn_probability || 0), 0);

  let tenure = 0, lowCsat = 0, monthToMonth = 0, complaints = 0;
  high.forEach((c) => {
    const f = parseFeatures(c);
    if (f.Tenure_Months !== undefined && Number(f.Tenure_Months) < 12) tenure++;
    if (f.CustomerSatisfactionScore !== undefined && Number(f.CustomerSatisfactionScore) <= 3.0) lowCsat++;
    if (f.ContractType === "Month-to-Month") monthToMonth++;
    if ((f.NumComplaints !== undefined && Number(f.NumComplaints) > 0) || (f.BillingComplaintsCount !== undefined && Number(f.BillingComplaintsCount) > 0)) complaints++;
  });
  const h = Math.max(1, highCount);
  const share = (n) => Number(((n / h) * 100).toFixed(1));
  const drivers = [
    { label: "Complaints or support escalations", pct: share(complaints) },
    { label: "Low satisfaction score (3.0 or below)", pct: share(lowCsat) },
    { label: "Month-to-month contract", pct: share(monthToMonth) },
    { label: "Short tenure (under 12 months)", pct: share(tenure) },
  ].sort((a, b) => b.pct - a.pct);

  const segMap = {};
  const segRisk = {};
  customers.forEach((c) => {
    const seg = c.segment_name || "Standard";
    segMap[seg] = (segMap[seg] || 0) + 1;
    const r = segRisk[seg] || (segRisk[seg] = { name: seg, total: 0, high: 0, medium: 0, low: 0 });
    r.total += 1;
    const t = (c.risk_tier || "").toLowerCase();
    if (r[t] !== undefined) r[t] += 1;
  });

  return {
    total, highCount, medCount, lowCount,
    highPct: ((highCount / total) * 100).toFixed(1),
    avgProbPct: (avgProb * 100).toFixed(1),
    retentionRate: ((1 - avgProb) * 100).toFixed(1),
    avgMonthlyBill,
    atRiskRevenue,
    drivers,
    topSegment: Object.entries(segMap).sort((a, b) => b[1] - a[1])[0]?.[0],
    segmentRisk: Object.values(segRisk).sort((x, y) => y.total - x.total),
  };
}
