import { useEffect, useState, useCallback, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { getCustomerContext, listCustomers, updateStatus } from "../api/client";
import AppShell from "../components/AppShell/AppShell";
import CustomerHeader from "../components/CustomerHeader/CustomerHeader";
import RiskCard from "../components/RiskCard/RiskCard";
import FactorsList from "../components/FactorsList/FactorsList";
import NextStep from "../components/NextStep/NextStep";
import SegmentCard from "../components/SegmentCard/SegmentCard";
import EmailPreview from "../components/EmailPreview/EmailPreview";
import CallScriptPreview from "../components/CallScriptPreview/CallScriptPreview";
import ErrorBanner from "../components/ErrorBanner/ErrorBanner";
import { DetailSkeleton } from "../components/Skeleton/Skeleton";
import ProfileList from "../components/ProfileList/ProfileList";
import { useToast } from "../components/Toast/ToastContext";
import { STATUS_OPTIONS } from "../utils/customers";
import styles from "./Page.module.css";

/**
 * Customer record: who they are, how likely they are to leave and why, what to do next,
 * and drafts for the outreach.
 * Props:
 *   customerId: string
 *   customer: optional list record (name, status, features) passed from the table
 *   activeTab / onNavigate: sidebar state; onBack: return to the previous list
 */
export default function CustomerDetail({ customerId, customer: initialCustomer, activeTab = "customers", onNavigate, onBack }) {
  const [context, setContext] = useState(null);
  const [customer, setCustomer] = useState(initialCustomer || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [emailSignal, setEmailSignal] = useState(0);
  const [callSignal, setCallSignal] = useState(0);
  const actionsRef = useRef(null);
  const { addToast } = useToast();

  const fetchContext = useCallback(async () => {
    setLoading(true);
    setError(null);
    setContext(null);
    try {
      setContext(await getCustomerContext(customerId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => { fetchContext(); }, [fetchContext]);

  // A customer opened right after creation has no list record yet; look it up so the profile can render.
  useEffect(() => {
    if (customer) return;
    let alive = true;
    listCustomers()
      .then((all) => { if (alive) setCustomer(all.find((c) => c.customer_id === customerId) || null); })
      .catch(() => {});
    return () => { alive = false; };
  }, [customer, customerId]);

  const handleStatusChange = async (status) => {
    if (!status || status === customer?.retention_status) return;
    const label = STATUS_OPTIONS.find(([v]) => v === status)?.[1] ?? status;
    setUpdating(true);
    try {
      setCustomer(await updateStatus(customerId, status));
      addToast(`Status changed to "${label}".`, "success");
    } catch (err) {
      addToast(`Could not update status: ${err.message}`, "error");
    } finally {
      setUpdating(false);
    }
  };

  const goToActions = (setSignal) => {
    setSignal((n) => n + 1);
    actionsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <AppShell activeTab={activeTab} onNavigate={onNavigate}>
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <button id="btn-back" className={styles.crumbBtn} onClick={onBack}>
          <ArrowLeft size={14} /> Back to list
        </button>
        <span aria-hidden="true">/</span>
        <span>{customer?.name || customerId}</span>
      </nav>

      <CustomerHeader customerId={customerId} customer={customer} riskTier={context?.prediction?.risk_tier} />

      {loading && <DetailSkeleton />}
      {error && (
        <section className={styles.panel}>
          <ErrorBanner title="We couldn't load this customer's risk details." message={error} onRetry={fetchContext} />
        </section>
      )}

      {context && (
        <>
          <div className={styles.detailGrid}>
            <div className={styles.col}>
              <RiskCard prediction={context.prediction} />
              <FactorsList explanation={context.explanation} prediction={context.prediction} />
              <NextStep
                context={context}
                status={customer?.retention_status ?? "not_contacted"}
                updating={updating || !customer}
                onGenerateEmail={() => goToActions(setEmailSignal)}
                onPrepareCall={() => goToActions(setCallSignal)}
                onStatusChange={handleStatusChange}
              />
            </div>
            <div className={styles.col}>
              <SegmentCard segment={context.segment} />
              <ProfileList customer={customer} />
            </div>
          </div>

          <div className={styles.actionGrid} ref={actionsRef} style={{ scrollMarginTop: 16 }}>
            <EmailPreview customerId={customerId} customerName={customer?.name} startSignal={emailSignal} />
            <CallScriptPreview
              customerId={customerId}
              customerName={customer?.name}
              context={context}
              retentionStatus={customer?.retention_status}
              startSignal={callSignal}
            />
          </div>
        </>
      )}
    </AppShell>
  );
}
