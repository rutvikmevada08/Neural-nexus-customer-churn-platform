import styles from "./EmptyState.module.css";

/** Plain empty state: what is missing, why, and what to do next. */
export default function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className={styles.empty}>
      {Icon && <Icon size={22} className={styles.icon} aria-hidden="true" />}
      <p className={styles.title}>{title}</p>
      {children && <p className={styles.text}>{children}</p>}
      {action}
    </div>
  );
}
