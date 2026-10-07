import { humanizeFeature, impactLevel } from "../../utils/customers";
import styles from "./FactorsList.module.css";

const MODEL_LABEL = { deep_learning: "Deep learning model", supervised: "XGBoost model" };

/**
 * Why this customer may leave: factor, impact and meaning in plain words.
 * The SHAP values sit under an optional "Technical explanation".
 */
export default function FactorsList({ explanation, prediction }) {
  const factors = explanation?.top_factors ?? [];
  const maxAbs = Math.max(1e-9, ...factors.map((f) => Math.abs(f.impact)));
  const models = prediction
    ? [["Deep learning model", prediction.deep_learning_probability], ["XGBoost model", prediction.supervised_probability]]
        .filter(([, v]) => typeof v === "number")
    : [];

  return (
    <section className={styles.card} aria-label="Why this customer may leave">
      <div className={styles.head}>
        <h2 className={styles.title}>Why this customer may leave</h2>
        <p className={styles.note}>The factors that most influence this customer's churn likelihood, strongest first.</p>
      </div>

      {factors.length === 0 ? (
        <p className={styles.empty}>No explanation is available for this customer.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr><th>Factor</th><th>Impact</th><th>What it means</th></tr>
            </thead>
            <tbody>
              {factors.map((f) => {
                const raises = f.impact > 0;
                return (
                  <tr key={f.feature}>
                    <td className={styles.factor}>{humanizeFeature(f.feature)}</td>
                    <td className={styles.impactCell}>
                      <span className={styles.level}>{impactLevel(f.impact, maxAbs)}</span>
                      <span className={`${styles.dir} ${raises ? styles.up : styles.down}`}>
                        {raises ? "Raises risk" : "Lowers risk"}
                      </span>
                    </td>
                    <td className={styles.meaning}>{f.business_meaning}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {factors.length > 0 && (
        <details className={styles.tech}>
          <summary>Technical explanation</summary>
          <div className={styles.techBody}>
            <p className={styles.techText}>
              Each value is a SHAP contribution: how much that factor moved this customer's churn score up
              (to the right) or down (to the left) compared with an average customer. Impact labels above are relative
              to the other factors shown.
            </p>
            <ul className={styles.list}>
              {factors.map((f) => {
                const raises = f.impact > 0;
                const half = (Math.abs(f.impact) / maxAbs) * 50;
                return (
                  <li key={f.feature} className={styles.item}>
                    <code className={styles.feature}>{f.feature}</code>
                    <div className={styles.chart} role="img"
                         aria-label={`${f.feature} ${raises ? "raises" : "lowers"} the score by ${Math.abs(f.impact).toFixed(2)}`}>
                      <i className={styles.axis} />
                      <i className={`${styles.bar} ${raises ? styles.upBar : styles.downBar}`}
                         style={raises ? { left: "50%", width: `${half}%` } : { right: "50%", width: `${half}%` }} />
                    </div>
                    <span className={`${styles.value} ${raises ? styles.up : styles.down}`}>
                      {raises ? "+" : "-"}{Math.abs(f.impact).toFixed(2)}
                    </span>
                  </li>
                );
              })}
            </ul>
            {models.length > 0 && (
              <dl className={styles.models}>
                {models.map(([label, v]) => (
                  <div key={label}><dt>{label}</dt><dd>{(v * 100).toFixed(1)}%</dd></div>
                ))}
                {prediction.model_used && (
                  <div><dt>Used for this record</dt><dd>{MODEL_LABEL[prediction.model_used] || prediction.model_used.replace(/_/g, " ")}</dd></div>
                )}
              </dl>
            )}
          </div>
        </details>
      )}
    </section>
  );
}
