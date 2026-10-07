import { useMemo, useState } from "react";
import { FileText, BarChart3 } from "lucide-react";
import { generateExecutiveInsight } from "../api/client";
import AppShell from "../components/AppShell/AppShell";
import PageHeader from "../components/PageHeader/PageHeader";
import StatCard from "../components/StatCard/StatCard";
import ErrorBanner from "../components/ErrorBanner/ErrorBanner";
import EmptyState from "../components/EmptyState/EmptyState";
import { TableSkeleton } from "../components/Skeleton/Skeleton";
import { useToast } from "../components/Toast/ToastContext";
import { ProbabilityHistogram, RiskSplit, BarList, SegmentRisk } from "../components/Charts/Charts";
import useCustomers from "../hooks/useCustomers";
import { computeAnalytics } from "../utils/analytics";
import { moneyCompact, money } from "../utils/customers";
import styles from "./Page.module.css";

function Panel({ title, note, children }) {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHead}>
        <h2 className={styles.panelTitle}>{title}</h2>
        {note && <span className={styles.panelNote}>{note}</span>}
      </div>
      <div className={styles.panelBody}>{children}</div>
    </section>
  );
}

/** Risk insights: how risk is distributed, which segments carry it, and what high-risk customers have in common. */
export default function RiskInsightsPage({ onNavigate }) {
  const { customers, loading, error, refresh, ready } = useCustomers();
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const { addToast } = useToast();

  const a = useMemo(() => computeAnalytics(customers), [customers]);

  const handleGenerateSummary = async () => {
    setLoadingSummary(true);
    try {
      const res = await generateExecutiveInsight({
        total: a.total,
        highCount: a.highCount,
        highPct: a.highPct,
        atRiskRevenue: (a.atRiskRevenue / 1000).toFixed(1),
        topSegment: a.topSegment || "High-Value Enterprise",
      });
      setSummary(res.insight);
      addToast("Executive summary updated.", "success");
    } catch (err) {
      addToast(`Could not generate the summary: ${err.message}`, "error");
    } finally {
      setLoadingSummary(false);
    }
  };

  return (
    <AppShell activeTab="analytics" onNavigate={onNavigate}>
      <PageHeader
        title="Risk insights"
        description="See how churn risk is distributed, which segments carry the most risk, and what high-risk customers have in common."
        actions={
          <button className="btn btnPrimary" onClick={handleGenerateSummary} disabled={loadingSummary || loading || !a}>
            <FileText size={16} />
            {loadingSummary ? "Writing summary..." : summary ? "Regenerate executive summary" : "Generate executive summary"}
          </button>
        }
      />

      {loading && <section className={styles.panel}><TableSkeleton rows={6} /></section>}
      {error && <section className={styles.panel}><ErrorBanner title="We couldn't load customer information." message={error} onRetry={refresh} /></section>}

      {ready && !a && (
        <section className={styles.panel}>
          <EmptyState icon={BarChart3} title="No customer data to analyse yet">
            Add a customer, or run <code>python seed.py</code> in the backend to load sample data.
          </EmptyState>
        </section>
      )}

      {ready && a && (
        <>
          <div className={styles.kpis}>
            <StatCard title="High-risk share" value={`${a.highPct}%`} tone="high" note={`${a.highCount.toLocaleString()} customers`} />
            <StatCard title="Average churn probability" value={`${a.avgProbPct}%`} />
            <StatCard title="Expected retention" value={`${a.retentionRate}%`} tone="good" note="100% minus average churn probability" />
            <StatCard title="Average monthly value" value={money(a.avgMonthlyBill)} />
            <StatCard title="Monthly revenue at risk" value={moneyCompact(a.atRiskRevenue)} note="High-risk, weighted by probability" />
          </div>

          {summary && (
            <Panel title="Executive summary" note="Written from the figures on this page">
              <p className={styles.aiText}>{summary}</p>
            </Panel>
          )}

          <div className={styles.twoCol}>
            <Panel title="Churn probability distribution" note={`${a.total.toLocaleString()} customers`}>
              <ProbabilityHistogram values={customers.map((c) => c.churn_probability)} height={170} />
            </Panel>
            <Panel title="Risk levels" note="High is 70% and above, medium is 45% to 70%">
              <RiskSplit high={a.highCount} medium={a.medCount} low={a.lowCount} />
            </Panel>
          </div>

          <div className={styles.twoCol}>
            <Panel title="What high-risk customers have in common" note="Share of high-risk customers with each trait">
              <BarList items={a.drivers.map((d) => ({ label: d.label, value: d.pct }))} />
            </Panel>
            <Panel title="Risk by segment" note="Customer segments from clustering">
              <SegmentRisk rows={a.segmentRisk} />
            </Panel>
          </div>
        </>
      )}
    </AppShell>
  );
}
