import { HIGH_THRESHOLD, MEDIUM_THRESHOLD, RISK_TIER_LABEL } from "../../utils/customers";
import styles from "./RiskCard.module.css";

/**
 * Churn prediction: the likelihood in plain words, the risk level, and where it sits on the risk scale.
 * prediction: { customer_id, churn_probability, risk_tier }
 */
export default function RiskCard({ prediction }) {
  const { churn_probability, risk_tier } = prediction;
  const pct = churn_probability * 100;
  const tier = risk_tier.toLowerCase();

  return (
    <section className={styles.card} aria-label="Churn prediction">
      <div className={styles.headline}>
        <span className={`${styles.pct} ${styles[tier]}`}>{pct.toFixed(0)}%</span>
        <div className={styles.verdict}>
          <span className={styles.caption}>likelihood of churn</span>
          <span className={`${styles.tier} ${styles[tier]}`}>{RISK_TIER_LABEL[tier] ?? risk_tier}</span>
        </div>
      </div>

      <div className={styles.scale} role="img" aria-label={`Churn likelihood ${pct.toFixed(0)} percent, ${RISK_TIER_LABEL[tier] ?? risk_tier}`}>
        <div className={styles.zones}>
          <span style={{ width: `${MEDIUM_THRESHOLD * 100}%` }} />
          <span style={{ width: `${(HIGH_THRESHOLD - MEDIUM_THRESHOLD) * 100}%` }} />
          <span style={{ width: `${(1 - HIGH_THRESHOLD) * 100}%` }} />
        </div>
        <i className={styles.marker} style={{ left: `${Math.min(99.5, pct)}%` }} />
        <div className={styles.ticks}>
          <span style={{ left: 0 }}>Low</span>
          <span style={{ left: `${MEDIUM_THRESHOLD * 100}%` }}>Medium from {Math.round(MEDIUM_THRESHOLD * 100)}%</span>
          <span style={{ right: 0 }}>High from {Math.round(HIGH_THRESHOLD * 100)}%</span>
        </div>
      </div>
    </section>
  );
}
