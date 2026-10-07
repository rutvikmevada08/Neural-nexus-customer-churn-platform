import AvatarBadge from "../AvatarBadge/AvatarBadge";
import StatusBadge from "../StatusBadge/StatusBadge";
import { formatDate, money, monthlyValue, parseFeatures } from "../../utils/customers";
import styles from "./CustomerHeader.module.css";

/** Identity and key account facts for the customer record. Facts missing from the data are left out, not guessed. */
export default function CustomerHeader({ customerId, customer, riskTier }) {
  const f = parseFeatures(customer);
  const value = monthlyValue(customer);
  const facts = [
    ["Customer ID", customerId],
    f.Tenure_Months !== undefined && f.Tenure_Months !== "" ? ["Customer for", `${f.Tenure_Months} months`] : null,
    f.PlanType ? ["Plan", f.PlanType] : null,
    value !== null ? ["Monthly value", money(value)] : null,
    customer?.segment_name ? ["Segment", customer.segment_name] : null,
    customer?.last_contacted_at ? ["Last contact", formatDate(customer.last_contacted_at)] : null,
  ].filter(Boolean);

  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <AvatarBadge name={customer?.name || customerId} size={48} />
        <div className={styles.nameBlock}>
          <h1 className={styles.name}>{customer?.name || customerId}</h1>
          {customer && <StatusBadge type="status" value={customer.retention_status} riskTier={riskTier || customer.risk_tier} />}
        </div>
      </div>
      <dl className={styles.facts}>
        {facts.map(([label, v]) => (
          <div key={label}><dt>{label}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </header>
  );
}
