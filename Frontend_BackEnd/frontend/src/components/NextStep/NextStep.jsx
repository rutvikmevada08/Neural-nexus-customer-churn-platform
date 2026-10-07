import { Mail, PhoneCall, CheckCheck } from "lucide-react";
import { nextStepSummary, STATUS_OPTIONS } from "../../utils/customers";
import styles from "./NextStep.module.css";

/**
 * Recommended next step. The sentence is built from the prediction and top factors,
 * not generated, so it always matches the numbers on the page.
 */
export default function NextStep({ context, status, updating, onGenerateEmail, onPrepareCall, onStatusChange }) {
  const canMarkContacted = status === "not_contacted";
  return (
    <section className={styles.card} aria-label="Recommended next step">
      <h2 className={styles.title}>Recommended next step</h2>
      <p className={styles.text}>{nextStepSummary(context.prediction, context.explanation?.top_factors)}</p>

      <div className={styles.actions}>
        <button className="btn btnPrimary" onClick={onGenerateEmail}>
          <Mail size={16} /> Generate retention email
        </button>
        <button className="btn" onClick={onPrepareCall}>
          <PhoneCall size={16} /> Prepare call script
        </button>
        {canMarkContacted && (
          <button className="btn" disabled={updating} onClick={() => onStatusChange("email_sent")}>
            <CheckCheck size={16} /> Mark as contacted
          </button>
        )}
      </div>

      <label className={styles.statusRow}>
        <span>Retention status</span>
        <select
          className="field-input"
          style={{ width: "auto", minWidth: 200 }}
          value={status}
          disabled={updating}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </section>
  );
}
