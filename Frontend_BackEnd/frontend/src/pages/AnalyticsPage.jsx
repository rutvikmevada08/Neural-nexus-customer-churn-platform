import { useEffect, useState, useCallback, useMemo } from "react";
import { FileText } from "lucide-react";
import { listCustomers, generateExecutiveInsight } from "../api/client";
import Sidebar from "../components/Sidebar/Sidebar";
import StatCard from "../components/StatCard/StatCard";
import ErrorBanner from "../components/ErrorBanner/ErrorBanner";
import { TableSkeleton } from "../components/Skeleton/Skeleton";
import { useToast } from "../components/Toast/ToastContext";
import { ProbabilityHistogram, RiskSplit, BarList, SegmentRisk } from "../components/Charts/Charts";
import styles from "./Page.module.css";

export default function AnalyticsPage({ onNavigate }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [aiInsight, setAiInsight] = useState(null);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const { addToast } = useToast();

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listCustomers();
      setCustomers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  // Derived real analytics computations
  const analytics = useMemo(() => {
    if (!customers || customers.length === 0) {
      return {
        total: 0,
        highCount: 0,
        medCount: 0,
        lowCount: 0,
        highPct: 0,
        medPct: 0,
        lowPct: 0,
        retentionRate: 0,
        atRiskRevenue: 0,
        avgMonthlyBill: 0,
        segments: [],
        segmentRisk: [],
        avgProbPct: 0,
        drivers: [],
      };
    }

    const total = customers.length;
    const highCustomers = customers.filter((c) => c.risk_tier?.toLowerCase() === "high");
    const medCustomers  = customers.filter((c) => c.risk_tier?.toLowerCase() === "medium");
    const lowCustomers  = customers.filter((c) => c.risk_tier?.toLowerCase() === "low");

    const highCount = highCustomers.length;
    const medCount  = medCustomers.length;
    const lowCount  = lowCustomers.length;
    const highPct = (highCount/total)*100;
    const medPct  = (medCount/total)*100;
    const lowPct  = (lowCount / total)*100;
    const sumProb = customers.reduce((acc, c) => acc + (c.churn_probability || 0), 0);
    const avgProb = sumProb / total;
    const retentionRate = (1 - avgProb) * 100;
    const getFeatures = (c) => {
      if (!c || !c.features_json) return {};
      if (typeof c.features_json === "object") return c.features_json;
      try { return JSON.parse(c.features_json); } catch (e) { return {}; }
    };

    // Real Avg Monthly Bill from c.features_json
    let totalMonthlyCharges = 0;
    customers.forEach((c) => {
      const f = getFeatures(c);
      const mc = f.MonthlyCharges !== undefined ? Number(f.MonthlyCharges) : 65.0;
      totalMonthlyCharges += mc;
    });
    const avgMonthlyBill = (totalMonthlyCharges / total).toFixed(2);

    // Real At-Risk Revenue: sum(MonthlyCharges * churn_probability) for high-risk accounts
    let rawAtRiskRev = 0;
    highCustomers.forEach((c) => {
      const f = getFeatures(c);
      const mc = f.MonthlyCharges !== undefined ? Number(f.MonthlyCharges) : 65.0;
      rawAtRiskRev += mc * (c.churn_probability || 0);
    });

    // Real Churn Drivers computed dynamically across High-Risk accounts
    let tenureCount = 0;
    let lowCsatCount = 0;
    let mtmContractCount = 0;
    let complaintCount = 0;

    highCustomers.forEach((c) => {
      const f = getFeatures(c);
      if (f.Tenure_Months !== undefined && Number(f.Tenure_Months) < 12) tenureCount++;
      if (f.CustomerSatisfactionScore !== undefined && Number(f.CustomerSatisfactionScore) <= 3.0) lowCsatCount++;
      if (f.ContractType === "Month-to-Month") mtmContractCount++;
      if ((f.NumComplaints !== undefined && Number(f.NumComplaints) > 0) || (f.BillingComplaintsCount !== undefined && Number(f.BillingComplaintsCount) > 0)) complaintCount++;
    });

    const hTotal = Math.max(1, highCount);
    const drivers = [
      { label: "Customer complaints & support escalations", pct: Number(((complaintCount / hTotal) * 100).toFixed(1)) },
      { label: "Low satisfaction rating (CSAT ≤ 3.0)", pct: Number(((lowCsatCount / hTotal) * 100).toFixed(1)) },
      { label: "Lack of long-term contract (Month-to-Month)", pct: Number(((mtmContractCount / hTotal) * 100).toFixed(1)) },
      { label: "Short customer tenure (<12 months)", pct: Number(((tenureCount / hTotal) * 100).toFixed(1)) },
    ].sort((a, b) => b.pct - a.pct);

    // Segment counts
    const segMap = {};
    customers.forEach((c) => {
      const seg = c.segment_name || "Standard";
      segMap[seg] = (segMap[seg] || 0) + 1;
    });

    const segRisk = {};
    customers.forEach((c) => {
      const seg = c.segment_name || "Standard";
      const r = segRisk[seg] || (segRisk[seg] = { name: seg, total: 0, high: 0, medium: 0, low: 0 });
      r.total += 1;
      const t = (c.risk_tier || "").toLowerCase();
      if (r[t] !== undefined) r[t] += 1;
    });
    const segmentRisk = Object.values(segRisk).sort((x, y) => y.total - x.total);
    const avgProbPct = (avgProb * 100).toFixed(1);

    const segments = Object.entries(segMap).map(([name, count]) => ({
      name,
      count,
      pct: (count / total * 100).toFixed(1),
    })).sort((a, b) => b.count - a.count);

    return {
      total,
      highCount,
      medCount,
      lowCount,
      highPct: highPct.toFixed(1),
      medPct: medPct.toFixed(1),
      lowPct: lowPct.toFixed(1),
      retentionRate: retentionRate.toFixed(1),
      atRiskRevenue: (rawAtRiskRev / 1000).toFixed(1), // $K
      avgMonthlyBill,
      segments,
      segmentRisk,
      avgProbPct,
      drivers,
    };
  }, [customers]);

  const handleGenerateAIInsight = async () => {
    setLoadingInsight(true);
    try {
      const metrics = {
        total: analytics.total,
        highCount: analytics.highCount,
        highPct: analytics.highPct,
        atRiskRevenue: analytics.atRiskRevenue,
        topSegment: analytics.segments[0]?.name || "High-Value Enterprise",
      };
      const res = await generateExecutiveInsight(metrics);
      setAiInsight(res.insight);
      addToast("Executive summary updated.", "success");
    } catch (err) {
      addToast(`Could not generate summary: ${err.message}`, "error");
    } finally {
      setLoadingInsight(false);
    }
  };

  return (
    <div className={styles.shell}>
      <Sidebar activeTab="analytics" onTabSelect={onNavigate} />

      <div className={styles.main}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Analytics</h1>
            <p className={styles.subtitle}>
              Risk distribution, segment breakdown and the profile traits most common among high-risk customers.
            </p>
          </div>
          <div className={styles.actions}>
            <button className="btn btnPrimary" onClick={handleGenerateAIInsight} disabled={loadingInsight || loading || customers.length === 0}>
              <FileText size={15} />
              {loadingInsight ? "Writing summary..." : "Generate executive summary"}
            </button>
          </div>
        </header>

        {loading && <TableSkeleton rows={6} />}
        {error && <ErrorBanner message={error} onRetry={fetchCustomers} />}

        {!loading && !error && customers.length === 0 && (
          <p className={styles.empty}>No customer data to analyse yet. Seed the backend or add a customer first.</p>
        )}

        {!loading && !error && customers.length > 0 && (
          <>
            <div className={styles.kpis}>
              <StatCard title="High-risk share" value={`${analytics.highPct}%`} tone="high" note={`${analytics.highCount.toLocaleString()} customers`} />
              <StatCard title="Average churn probability" value={`${analytics.avgProbPct}%`} />
              <StatCard title="Expected retention" value={`${analytics.retentionRate}%`} tone="good" note="1 minus average churn probability" />
              <StatCard title="Average monthly bill" value={`$${analytics.avgMonthlyBill}`} />
              <StatCard title="Monthly revenue at risk" value={`$${analytics.atRiskRevenue}K`} note="High-risk, probability-weighted" />
            </div>

            {aiInsight && (
              <section className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 className={styles.sectionTitle}>Executive summary</h2>
                  <span className={styles.sectionNote}>Generated from the figures on this page</span>
                </div>
                <p className={styles.aiText}>{aiInsight}</p>
              </section>
            )}

            <div className={styles.twoCol}>
              <section className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 className={styles.sectionTitle}>Churn probability distribution</h2>
                  <span className={styles.sectionNote}>{analytics.total.toLocaleString()} customers</span>
                </div>
                <ProbabilityHistogram values={customers.map((c) => c.churn_probability)} height={170} />
              </section>

              <section className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 className={styles.sectionTitle}>Risk segmentation</h2>
                  <span className={styles.sectionNote}>High 70% and above, medium 45% to 70%</span>
                </div>
                <RiskSplit high={analytics.highCount} medium={analytics.medCount} low={analytics.lowCount} />
              </section>
            </div>

            <div className={styles.twoCol}>
              <section className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 className={styles.sectionTitle}>Traits among high-risk customers</h2>
                  <span className={styles.sectionNote}>Share of high-risk customers with each trait</span>
                </div>
                <BarList items={analytics.drivers.map((d) => ({ label: d.label, value: d.pct }))} tone="var(--ink-2)" />
              </section>

              <section className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 className={styles.sectionTitle}>Risk by segment</h2>
                  <span className={styles.sectionNote}>Segments from K-Means clustering</span>
                </div>
                <SegmentRisk rows={analytics.segmentRisk} />
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
