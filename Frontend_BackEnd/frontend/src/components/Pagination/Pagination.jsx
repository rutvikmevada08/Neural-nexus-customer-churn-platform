import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "../../pages/Page.module.css";

export default function Pagination({ currentPage, totalPages, pageSize, total, onPageChange, noun = "customers" }) {
  const from = (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, total);
  return (
    <div className={styles.pagination}>
      <span>{from}-{to} of {total.toLocaleString()} {noun}</span>
      <div className={styles.pageButtons}>
        <button className={styles.pageBtn} disabled={currentPage === 1} onClick={() => onPageChange(Math.max(1, currentPage - 1))}>
          <ChevronLeft size={14} /> Previous
        </button>
        <span>Page {currentPage} of {totalPages}</span>
        <button className={styles.pageBtn} disabled={currentPage >= totalPages} onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}>
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
