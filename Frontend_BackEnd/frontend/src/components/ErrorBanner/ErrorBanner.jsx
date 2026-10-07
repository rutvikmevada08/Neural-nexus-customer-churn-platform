import { CircleAlert } from "lucide-react";
import styles from "./ErrorBanner.module.css";

/** Error with the reason from the server and a retry action. `title` says what failed. */
export default function ErrorBanner({ title = "We couldn't load this information.", message, onRetry }) {
  return (
    <div className={styles.banner} role="alert">
      <span className={styles.icon}><CircleAlert size={18} /></span>
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        {message && <p className={styles.message}>{message}</p>}
      </div>
      {onRetry && (
        <button className={styles.retry} onClick={onRetry}>Try again</button>
      )}
    </div>
  );
}
