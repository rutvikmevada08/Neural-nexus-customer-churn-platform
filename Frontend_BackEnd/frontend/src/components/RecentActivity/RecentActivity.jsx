import { useMemo } from "react";
import { Activity } from "lucide-react";
import StatusBadge from "../StatusBadge/StatusBadge";
import EmptyState from "../EmptyState/EmptyState";
import { formatDate } from "../../utils/customers";
import styles from "./RecentActivity.module.css";

/**
 * Most recent outreach, taken from each customer's last contact date.
 * The backend keeps no separate activity log, so this shows only what is recorded.
 */
export default function RecentActivity({ customers = [], onSelectCustomer, limit = 6 }) {
  const items = useMemo(
    () => customers
      .filter((c) => c.last_contacted_at && !Number.isNaN(new Date(c.last_contacted_at).getTime()))
      .sort((a, b) => new Date(b.last_contacted_at) - new Date(a.last_contacted_at))
      .slice(0, limit),
    [customers, limit]
  );

  return (
    <section className={styles.panel} aria-label="Recent retention activity">
      <h2 className={styles.title}>Recent retention activity</h2>
      {items.length === 0 ? (
        <EmptyState icon={Activity} title="No outreach recorded yet">
          Contacts appear here once a customer's status is updated.
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {items.map((c) => (
            <li key={c.customer_id}>
              <button className={styles.item} onClick={() => onSelectCustomer(c.customer_id, c)}>
                <span className={styles.name}>{c.name}</span>
                <span className={styles.date}>{formatDate(c.last_contacted_at)}</span>
                <StatusBadge type="status" value={c.retention_status} riskTier={c.risk_tier} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
