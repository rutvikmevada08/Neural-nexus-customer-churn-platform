import { useState, useCallback } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown, ChevronRight } from "lucide-react";
import { updateStatus } from "../../api/client";
import StatusBadge from "../StatusBadge/StatusBadge";
import AvatarBadge from "../AvatarBadge/AvatarBadge";
import { useToast } from "../Toast/ToastContext";
import { STATUS_OPTIONS, formatDate, money, monthlyValue, planOf } from "../../utils/customers";
import styles from "./CRMTable.module.css";

const COLUMNS = [
  { field: "name", label: "Customer" },
  { field: "risk_tier", label: "Risk" },
  { field: "churn_probability", label: "Churn probability" },
  { field: "plan", label: "Plan" },
  { field: "monthly_value", label: "Monthly value", numeric: true },
  { field: "last_contacted_at", label: "Last contact" },
  { field: "retention_status", label: "Status" },
];

/**
 * Customer table. Sorting is controlled by the page (sortField / sortOrder / onSort) so the
 * order applies to the whole filtered list rather than only the visible page.
 */
export default function CRMTable({ customers, onSelectCustomer, onStatusChanged, sortField, sortOrder, onSort }) {
  const [updatingId, setUpdatingId] = useState(null);
  const { addToast } = useToast();

  const handleStatusChange = useCallback(
    async (customerId, newStatus) => {
      if (!newStatus) return;
      const label = STATUS_OPTIONS.find(([v]) => v === newStatus)?.[1] ?? newStatus;
      setUpdatingId(customerId);
      try {
        const updated = await updateStatus(customerId, newStatus);
        onStatusChanged(updated);
        addToast(`Status changed to "${label}".`, "success");
      } catch (err) {
        addToast(`Could not update status: ${err.message}`, "error");
      } finally {
        setUpdatingId(null);
      }
    },
    [onStatusChanged, addToast]
  );

  const ariaSort = (field) => (sortField === field ? (sortOrder === "asc" ? "ascending" : "descending") : "none");

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronsUpDown size={12} className={styles.sortDim} />;
    return sortOrder === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  };

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {COLUMNS.map((col) => (
              <th key={col.field} aria-sort={ariaSort(col.field)} className={`${col.numeric ? styles.numHead : ""} ${col.field === "name" ? styles.stickyCol : ""}`}>
                <button className={`${styles.sortBtn} ${col.numeric ? styles.sortBtnNum : ""}`} onClick={() => onSort(col.field)}>
                  {col.label} <SortIcon field={col.field} />
                </button>
              </th>
            ))}
            <th><span className={styles.plainHead}>Action</span></th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => {
            const last = formatDate(c.last_contacted_at);
            const value = monthlyValue(c);
            const plan = planOf(c);
            return (
              <tr key={c.customer_id} className={styles.row} onClick={() => onSelectCustomer(c.customer_id, c)}>
                <td className={styles.stickyCol}>
                  <div className={styles.nameCell}>
                    <AvatarBadge name={c.name} size={30} />
                    <div className={styles.nameStack}>
                      <button
                        className={styles.nameLink}
                        onClick={(e) => { e.stopPropagation(); onSelectCustomer(c.customer_id, c); }}
                      >
                        {c.name}
                      </button>
                      <span className={styles.cid}>{c.customer_id}</span>
                    </div>
                  </div>
                </td>
                <td><StatusBadge type="risk" value={c.risk_tier} /></td>
                <td>
                  <div className={styles.probCell}>
                    <span className={styles.prob}>{(c.churn_probability * 100).toFixed(0)}%</span>
                    <div className={styles.track} aria-hidden="true">
                      <div className={`${styles.fill} ${styles[`bg${c.risk_tier}`] || ""}`} style={{ width: `${Math.round(c.churn_probability * 100)}%` }} />
                    </div>
                  </div>
                </td>
                <td className={styles.muted}>{plan || <span className={styles.na}>Not recorded</span>}</td>
                <td className={styles.num}>{value === null ? <span className={styles.na}>Not recorded</span> : money(value)}</td>
                <td className={styles.date}>{last || <span className={styles.na}>No contact yet</span>}</td>
                <td><StatusBadge type="status" value={c.retention_status} riskTier={c.risk_tier} /></td>
                <td onClick={(e) => e.stopPropagation()}>
                  <div className={styles.actionCell}>
                    <select
                      id={`status-select-${c.customer_id}`}
                      className={styles.statusSelect}
                      aria-label={`Update retention status for ${c.name}`}
                      value=""
                      disabled={updatingId === c.customer_id}
                      onChange={(e) => handleStatusChange(c.customer_id, e.target.value)}
                    >
                      <option value="">Update status</option>
                      {STATUS_OPTIONS.filter(([v]) => v !== c.retention_status).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    <button className={styles.openBtn} onClick={() => onSelectCustomer(c.customer_id, c)} aria-label={`Open ${c.name}`}>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
