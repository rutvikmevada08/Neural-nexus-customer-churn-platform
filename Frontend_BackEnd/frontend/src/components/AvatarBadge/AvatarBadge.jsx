import styles from "./AvatarBadge.module.css";

/** Neutral initials marker. Deliberately uncoloured so colour stays reserved for risk. */
export default function AvatarBadge({ name = "Customer", size = 28 }) {
  const getInitials = (str) => {
    if (!str) return "CU";
    const parts = str.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return str.slice(0, 2).toUpperCase();
  };
  return (
    <div className={styles.avatar} style={{ width: size, height: size, fontSize: size * 0.4 }} title={name} aria-hidden="true">
      {getInitials(name)}
    </div>
  );
}
