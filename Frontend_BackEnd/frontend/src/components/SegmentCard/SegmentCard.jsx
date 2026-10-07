import styles from "./SegmentCard.module.css";

/** segment: { id, name, description } */
export default function SegmentCard({ segment }) {
  return (
    <section className={styles.card} aria-label="Customer segment">
      <h2 className={styles.title}>Customer segment</h2>
      <p className={styles.name}>{segment.name}</p>
      <p className={styles.desc}>{segment.description}</p>
    </section>
  );
}
