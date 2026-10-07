import { useMemo } from "react";
import { RiskSplit, ProbabilityHistogram } from "../Charts/Charts";
import styles from "./RiskSummary.module.css";

/** Portfolio risk distribution, computed from the customers passed in. */
export default function RiskSummary({ customers = [] }) {
  const s = useMemo(() => {
    const tier = (c) => c.risk_tier?.toLowerCase();
    const high = customers.filter((c) => tier(c) === "high");
    const segmentCounts = {};
    high.forEach((c) => {
      const seg = c.segment_name || "Standard";
      segmentCounts[seg] = (segmentCounts[seg] || 0) + 1;
    });
    const top = Object.entries(segmentCounts).sort((a, b) => b[1] - a[1])[0];
    const contacted = customers.filter((c) => c.retention_status !== "not_contacted").length;
    return {
      high: high.length,
      medium: customers.filter((c) => tier(c) === "medium").length,
      low: customers.filter((c) => tier(c) === "low").length,
      topSegment: top ? top[0] : null,
      topSegmentShare: top ? Math.round((top[1] / high.length) * 100) : 0,
      contactedPct: customers.length ? Math.round((contacted / customers.length) * 100) : 0,
    };
  }, [customers]);

  return (
    <section className={styles.panel} aria-label="Risk distribution">
      <h2 className={styles.title}>Risk distribution</h2>

      <div className={styles.block}>
        <RiskSplit high={s.high} medium={s.medium} low={s.low} />
      </div>

      <div className={styles.block}>
        <h3 className={styles.heading}>Churn probability across customers</h3>
        <ProbabilityHistogram values={customers.map((c) => c.churn_probability)} height={130} />
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>Segment with most high-risk customers</dt>
          <dd>{s.topSegment ?? "No high-risk customers"}</dd>
          {s.topSegment && <span className={styles.sub}>{s.topSegmentShare}% of high-risk customers</span>}
        </div>
        <div>
          <dt>Customers with outreach recorded</dt>
          <dd>{s.contactedPct}%</dd>
        </div>
      </dl>
    </section>
  );
}
