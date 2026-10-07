import styles from "./StatCard.module.css";

/**
 * One figure in a KPI strip. No box of its own: the strip supplies the dividers.
 * `tone` only colours the value when the number itself signals risk.
 */
export default function StatCard({ title, value, note, tone = "default" }) {
  return (
    <div className={styles.stat}>
      <span className={styles.title}>{title}</span>
      <span className={`${styles.value} ${styles[tone] || ""}`}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </span>
      {note && <span className={styles.note}>{note}</span>}
    </div>
  );
}
