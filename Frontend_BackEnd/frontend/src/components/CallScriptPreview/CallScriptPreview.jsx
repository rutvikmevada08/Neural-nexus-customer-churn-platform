import { useState, useCallback, useEffect, useRef } from "react";
import { PhoneCall, RefreshCw, Copy, Check } from "lucide-react";
import { generateCallScript } from "../../api/client";
import LoadingSpinner from "../LoadingSpinner/LoadingSpinner";
import ErrorBanner from "../ErrorBanner/ErrorBanner";
import { useToast } from "../Toast/ToastContext";
import { fillPlaceholders } from "../../utils/text";
import { RISK_TIER_LABEL, STATUS_OPTIONS } from "../../utils/customers";
import styles from "./CallScriptPreview.module.css";

/**
 * Call preparation. Customer context and key concerns come from the prediction already on the page;
 * the talking points are generated on request. `startSignal` increments when a button elsewhere asks for them.
 */
export default function CallScriptPreview({ customerId, customerName, context, retentionStatus, startSignal = 0 }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [script, setScript] = useState(null);
  const [copied, setCopied] = useState(false);
  const { addToast } = useToast();

  const handleGenerate = useCallback(async () => {
    setLoading(true);
    setError(null);
    setScript(null);
    try {
      const data = await generateCallScript(customerId);
      setScript(fillPlaceholders(data.call_script, { customerName }));
      addToast("Call script drafted.", "success");
    } catch (err) {
      setError(err.message);
      addToast(`Could not generate the call script: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  }, [customerId, customerName, addToast]);

  const lastSignal = useRef(0);
  useEffect(() => {
    if (startSignal > lastSignal.current) {
      lastSignal.current = startSignal;
      handleGenerate();
    }
  }, [startSignal, handleGenerate]);

  const handleCopy = () => {
    if (!script) return;
    navigator.clipboard.writeText(script).then(() => {
      setCopied(true);
      addToast("Call script copied.", "info");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const points = script ? script.split("\n").map((l) => l.replace(/^[\u2022\-*]\s*/, "").trim()).filter(Boolean) : [];
  const concerns = (context?.explanation?.top_factors ?? []).filter((f) => f.impact > 0).slice(0, 3);
  const tier = (context?.prediction?.risk_tier || "").toLowerCase();
  const statusText = STATUS_OPTIONS.find(([v]) => v === retentionStatus)?.[1];

  return (
    <section className={styles.wrapper} aria-label="Call preparation">
      <div className={styles.head}>
        <h3 className={styles.title}>Call preparation</h3>
        <div className={styles.headActions}>
          {script && (
            <button className="btn btnSm" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
            </button>
          )}
          <button
            id={`btn-generate-script-${customerId}`}
            className={`btn btnSm ${script ? "" : "btnPrimary"}`}
            onClick={handleGenerate}
            disabled={loading}
          >
            {script ? <RefreshCw size={14} /> : <PhoneCall size={14} />}
            {loading ? "Generating..." : script ? "Regenerate" : "Generate call script"}
          </button>
        </div>
      </div>

      <div className={styles.block}>
        <h4 className={styles.sub}>Customer context</h4>
        <p className={styles.line}>
          {customerName || customerId}
          {context?.segment?.name ? `, ${context.segment.name} segment` : ""}
          {tier ? `. ${RISK_TIER_LABEL[tier] || context.prediction.risk_tier}` : ""}
          {context ? ` at ${Math.round(context.prediction.churn_probability * 100)}% likelihood of churn` : ""}
          {statusText ? `. Retention status: ${statusText.toLowerCase()}.` : "."}
        </p>
      </div>

      <div className={styles.block}>
        <h4 className={styles.sub}>Key concerns</h4>
        {concerns.length === 0 ? (
          <p className={styles.line}>No factors are currently raising this customer's risk.</p>
        ) : (
          <ul className={styles.bullets}>
            {concerns.map((f) => <li key={f.feature}>{f.business_meaning}</li>)}
          </ul>
        )}
      </div>

      <div className={styles.block}>
        <h4 className={styles.sub}>Suggested talking points</h4>
        {!script && !loading && !error && (
          <p className={styles.hint}>Generate talking points a representative can use on the call. They include any approved retention offers.</p>
        )}
        {loading && <LoadingSpinner label="Generating call script" />}
        {error && <ErrorBanner title="We couldn't generate the call script." message={error} onRetry={handleGenerate} />}
        {script && (
          <ol className={styles.points}>
            {points.map((line, i) => <li key={i}>{line}</li>)}
          </ol>
        )}
      </div>
    </section>
  );
}
