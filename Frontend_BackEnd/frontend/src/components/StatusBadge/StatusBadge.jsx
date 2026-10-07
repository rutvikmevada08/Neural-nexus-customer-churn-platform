import { RISK_LABEL, STATUS_DETAIL, statusLabel } from "../../utils/customers";
import styles from "./StatusBadge.module.css";

const STATUS_CLASS = {
  not_contacted: "notContacted",
  email_sent: "contacted",
  call_scheduled: "inProgress",
  resolved: "resolved",
};

/**
 * type="risk": a small tinted tag (High / Medium / Low).
 * type="status": retention status as plain text with a neutral marker; only retained gets a colour.
 * For status, pass `riskTier` so a high-risk customer who has not been contacted reads "Needs attention".
 */
export default function StatusBadge({ type, value, riskTier }) {
  if (type === "risk") {
    const key = (value || "").toLowerCase();
    const label = RISK_LABEL[key];
    if (!label) return <span className={styles.unknown}>{value}</span>;
    return <span className={`${styles.tag} ${styles[key]}`}>{label}</span>;
  }

  const cls = STATUS_CLASS[value];
  if (!cls) return <span className={styles.unknown}>{value}</span>;
  const attention = value === "not_contacted" && (riskTier || "").toLowerCase() === "high";
  return (
    <span className={`${styles.status} ${styles[cls]} ${attention ? styles.attention : ""}`} title={STATUS_DETAIL[value]}>
      <i className={styles.dot} aria-hidden="true" />
      {statusLabel(value, riskTier)}
    </span>
  );
}
