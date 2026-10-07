import styles from "./PageHeader.module.css";

/** Page title, one explanatory sentence, and the page's primary actions. */
export default function PageHeader({ title, description, actions, children }) {
  return (
    <header className={styles.header}>
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
        {children}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
