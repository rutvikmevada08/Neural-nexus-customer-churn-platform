import { useState, useCallback, useEffect, useRef } from "react";
import { Mail, RefreshCw, Copy, Check, Pencil } from "lucide-react";
import { generateEmail } from "../../api/client";
import LoadingSpinner from "../LoadingSpinner/LoadingSpinner";
import ErrorBanner from "../ErrorBanner/ErrorBanner";
import { useToast } from "../Toast/ToastContext";
import { fillPlaceholders } from "../../utils/text";
import styles from "./EmailPreview.module.css";

/**
 * Retention email: generate, review in an email-style preview, edit, and copy.
 * `startSignal` increments when a button elsewhere on the page asks for a draft.
 */
export default function EmailPreview({ customerId, customerName, startSignal = 0 }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState(null); // { subject, body }
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const { addToast } = useToast();

  const handleGenerate = useCallback(async () => {
    setLoading(true);
    setError(null);
    setDraft(null);
    setEditing(false);
    try {
      const data = await generateEmail(customerId);
      setDraft({
        subject: fillPlaceholders(data.email.subject, { customerName }),
        body: fillPlaceholders(data.email.body, { customerName }),
      });
      addToast("Retention email drafted.", "success");
    } catch (err) {
      setError(err.message);
      addToast(`Could not generate the email: ${err.message}`, "error");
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
    if (!draft) return;
    navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`).then(() => {
      setCopied(true);
      addToast("Email copied.", "info");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <section className={styles.wrapper} aria-label="Retention email">
      <div className={styles.head}>
        <h3 className={styles.title}>Retention email</h3>
        <div className={styles.headActions}>
          {draft && (
            <>
              <button className="btn btnSm" onClick={() => setEditing((e) => !e)}>
                <Pencil size={14} /> {editing ? "Done editing" : "Edit"}
              </button>
              <button className="btn btnSm" onClick={handleCopy}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
              </button>
            </>
          )}
          <button
            id={`btn-generate-email-${customerId}`}
            className={`btn btnSm ${draft ? "" : "btnPrimary"}`}
            onClick={handleGenerate}
            disabled={loading}
          >
            {draft ? <RefreshCw size={14} /> : <Mail size={14} />}
            {loading ? "Generating..." : draft ? "Regenerate" : "Generate email"}
          </button>
        </div>
      </div>

      {!draft && !loading && !error && (
        <p className={styles.hint}>Write a personalized email that speaks to this customer's main reasons for leaving.</p>
      )}
      {loading && <LoadingSpinner label="Generating email" />}
      {error && <ErrorBanner title="We couldn't generate the email." message={error} onRetry={handleGenerate} />}

      {draft && (
        <div className={styles.card}>
          <dl className={styles.meta}>
            <div><dt>To</dt><dd>{customerName || customerId}</dd></div>
            <div><dt>From</dt><dd>retention@nexustelecom.com</dd></div>
            <div>
              <dt>Subject</dt>
              <dd>
                {editing ? (
                  <input className="field-input" value={draft.subject} aria-label="Email subject"
                         onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
                ) : (
                  <strong>{draft.subject}</strong>
                )}
              </dd>
            </div>
          </dl>
          {editing ? (
            <textarea className={styles.editor} value={draft.body} aria-label="Email message" rows={12}
                      onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
          ) : (
            <p className={styles.body}>{draft.body}</p>
          )}
        </div>
      )}
    </section>
  );
}
