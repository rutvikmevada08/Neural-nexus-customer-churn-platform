import styles from "./Charts.module.css";
import { HIGH_THRESHOLD, MEDIUM_THRESHOLD } from "../../utils/customers";

const TONE = { high: "var(--high)", medium: "#D9892B", low: "#3AA676" };

/**
 * Distribution of churn probability across customers (10 bins).
 * Bars are coloured by the risk tier the bin falls in, so the chart doubles as a tier legend.
 */
export function ProbabilityHistogram({ values, height = 150 }) {
  const bins = Array.from({ length: 10 }, () => 0);
  values.forEach((v) => {
    const i = Math.min(9, Math.max(0, Math.floor((v || 0) * 10)));
    bins[i] += 1;
  });
  const max = Math.max(1, ...bins);
  const W = 520, padL = 34, padB = 22, padT = 8;
  const plotW = W - padL, plotH = height - padB - padT;
  const bw = plotW / 10;
  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t));

  const tone = (i) => {
    const mid = (i + 0.5) / 10;
    return mid >= HIGH_THRESHOLD ? TONE.high : mid >= MEDIUM_THRESHOLD ? TONE.medium : TONE.low;
  };

  return (
    <svg viewBox={`0 0 ${W} ${height}`} className={styles.svg} role="img"
         aria-label="Distribution of customers by churn probability">
      {ticks.map((t, i) => {
        const y = padT + plotH - (t / max) * plotH;
        return (
          <g key={i}>
            <line x1={padL} x2={W} y1={y} y2={y} className={styles.grid} />
            <text x={padL - 6} y={y + 3} textAnchor="end" className={styles.axis}>{t.toLocaleString()}</text>
          </g>
        );
      })}
      {bins.map((n, i) => {
        const h = (n / max) * plotH;
        return (
          <g key={i}>
            <rect x={padL + i * bw + 3} y={padT + plotH - h} width={bw - 6} height={Math.max(h, n ? 1 : 0)} fill={tone(i)} opacity="0.9">
              <title>{`${i * 10}-${(i + 1) * 10}%: ${n.toLocaleString()} customers`}</title>
            </rect>
            <text x={padL + i * bw + bw / 2} y={height - 6} textAnchor="middle" className={styles.axis}>{i * 10}</text>
          </g>
        );
      })}
      <text x={W} y={height - 6} textAnchor="end" className={styles.axis}>%</text>
    </svg>
  );
}

/** Single horizontal bar split into High / Medium / Low with a numeric legend underneath. */
export function RiskSplit({ high, medium, low }) {
  const total = Math.max(1, high + medium + low);
  const rows = [
    ["High", high, "high"],
    ["Medium", medium, "medium"],
    ["Low", low, "low"],
  ];
  return (
    <div>
      <div className={styles.split} role="img" aria-label={`High ${high}, medium ${medium}, low ${low}`}>
        {rows.map(([label, n, tier]) => (
          <span key={tier} style={{ width: `${(n / total) * 100}%`, background: TONE[tier] }} title={`${label}: ${n.toLocaleString()}`} />
        ))}
      </div>
      <dl className={styles.legend}>
        {rows.map(([label, n, tier]) => (
          <div key={tier}>
            <dt><i style={{ background: TONE[tier] }} />{label}</dt>
            <dd>{n.toLocaleString()} <span>{((n / total) * 100).toFixed(1)}%</span></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Ranked horizontal bars. items: [{ label, value, display, sub }] with value in 0-100. */
export function BarList({ items, tone = "var(--primary)" }) {
  return (
    <ul className={styles.barList}>
      {items.map((it) => (
        <li key={it.label}>
          <div className={styles.barHead}>
            <span>{it.label}</span>
            <strong>{it.display ?? `${it.value}%`}</strong>
          </div>
          <div className={styles.barTrack}><div style={{ width: `${Math.min(100, it.value)}%`, background: tone }} /></div>
          {it.sub && <p className={styles.barSub}>{it.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Segment rows with a small stacked risk bar per segment. rows: [{ name, total, high, medium, low }] */
export function SegmentRisk({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <table className={styles.segTable}>
      <thead>
        <tr><th>Segment</th><th className={styles.num}>Customers</th><th className={styles.num}>High risk</th><th>Risk mix</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name}>
            <td>{r.name}</td>
            <td className={styles.num}>{r.total.toLocaleString()}</td>
            <td className={styles.num}>{r.total ? ((r.high / r.total) * 100).toFixed(1) : "0.0"}%</td>
            <td>
              <div className={styles.mix} style={{ width: `${(r.total / max) * 100}%`, minWidth: 40 }}>
                <span style={{ width: `${(r.high / Math.max(1, r.total)) * 100}%`, background: TONE.high }} />
                <span style={{ width: `${(r.medium / Math.max(1, r.total)) * 100}%`, background: TONE.medium }} />
                <span style={{ width: `${(r.low / Math.max(1, r.total)) * 100}%`, background: TONE.low }} />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
