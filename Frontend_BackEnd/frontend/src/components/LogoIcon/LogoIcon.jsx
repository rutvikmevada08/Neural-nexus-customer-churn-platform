import styles from "./LogoIcon.module.css";

/** Neural Nexus mark: a shield outline with three linked nodes. Single colour, inherits text colour. */
export default function LogoIcon({ size = 28 }) {
  return (
    <span className={styles.mark} style={{ width: size, height: size }} role="img" aria-label="Neural Nexus">
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round">
        <path d="M16 3.5 26 7v8.2c0 6-4.1 10.6-10 13.3C10.1 25.8 6 21.200 6 15.200V7L16 3.5Z" />
        <path d="M12 12.500 20 11.500 16.500 20.500 12 12.500Z" strokeWidth="1.25" />
        <circle cx="12" cy="12.500" r="1.600" fill="currentColor" stroke="none" />
        <circle cx="20" cy="11.500" r="1.600" fill="currentColor" stroke="none" />
        <circle cx="16.500" cy="20.500" r="1.600" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}
