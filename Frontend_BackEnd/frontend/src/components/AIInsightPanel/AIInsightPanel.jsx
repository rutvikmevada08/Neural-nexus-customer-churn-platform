import { useMemo } from "react";
import { RiskSplit } from "../Charts/Charts";
import styles from "./AIInsightPanel.module.css";

/**
 * Portfolio summary rail. Aggregates risk figures from the active `customers` array.
 */
export default function AIInsightPanel({ customers = [] }) {
  const insights = useMemo(() => {
    if (!customers || customers.length === 0) {
      return {
        total: 0,
        highCount: 0,
        medCount: 0,
        lowCount: 0,
        highPct: 0,
        medPct: 0,
        lowPct: 0,
        topRiskSegment: "None",
        topSegmentPct: 0,
        engagementRate: 0,
        avgRiskScore: 0,
      };
    }

    const total = customers.length;
    const highCount = customers.filter((c) => c.risk_tier?.toLowerCase() === "high").length;
    const medCount = customers.filter((c) => c.risk_tier?.toLowerCase() === "medium").length;
    const lowCount = customers.filter((c) => c.risk_tier?.toLowerCase() === "low").length;

    const highCustomers = customers.filter((c) => c.risk_tier?.toLowerCase() === "high");
    const segmentCounts = {};
    highCustomers.forEach((c) => {
      const seg = c.segment_name || "Standard";
      segmentCounts[seg] = (segmentCounts[seg] || 0) + 1;
    });

    let topRiskSegment = "Standard";
    let maxCount = 0;
    Object.entries(segmentCounts).forEach(([seg, count]) => {
      if (count > maxCount) {
        maxCount = count;
        topRiskSegment = seg;
      }
    });

    const contactedCount = customers.filter((c) => c.retention_status !== "not_contacted").length;
    const sumProb = customers.reduce((acc, c) => acc + (c.churn_probability || 0), 0);

    return {
      total,
      highCount,
      medCount,
      lowCount,
      highPct: Math.round((highCount / total) * 100),
      medPct: Math.round((medCount / total) * 100),
      lowPct: Math.round((lowCount / total) * 100),
      topRiskSegment,
      topSegmentPct: highCustomers.length > 0 ? Math.round((maxCount / highCustomers.length) * 100) : 0,
      engagementRate: Math.round((contactedCount / total) * 100),
      avgRiskScore: (sumProb / total * 100).toFixed(1),
    };
  }, [customers]);

  return (
    <aside className={styles.panel} aria-label="Portfolio summary">
      <h2 className={styles.title}>Portfolio summary</h2>

      <section className={styles.block}>
        <h3 className={styles.heading}>Risk mix</h3>
        <RiskSplit high={insights.highCount} medium={insights.medCount} low={insights.lowCount} />
      </section>

      <section className={styles.block}>
        <h3 className={styles.heading}>Highest concentration of risk</h3>
        <p className={styles.segmentName}>{insights.topRiskSegment}</p>
        <p className={styles.subtext}>
          {insights.topSegmentPct}% of high-risk customers belong to this segment.
        </p>
      </section>

      <section className={styles.block}>
        <h3 className={styles.heading}>Retention coverage</h3>
        <dl className={styles.metrics}>
          <div>
            <dt>Contacted</dt>
            <dd>{insights.engagementRate}%</dd>
          </div>
          <div>
            <dt>Avg churn probability</dt>
            <dd>{insights.avgRiskScore}%</dd>
          </div>
        </dl>
      </section>
    </aside>
  );
}
