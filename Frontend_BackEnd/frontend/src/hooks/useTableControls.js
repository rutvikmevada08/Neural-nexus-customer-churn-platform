import { useEffect, useMemo, useState } from "react";
import { sortCustomers } from "../utils/customers";

/** Sort, paginate and page-reset logic shared by every customer table. `deps` reset the page when they change. */
export default function useTableControls(filtered, pageSize, deps = []) {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState("churn_probability");
  const [sortOrder, setSortOrder] = useState("desc");

  const onSort = (field) => {
    if (sortField === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder(field === "churn_probability" || field === "risk_tier" ? "desc" : "asc");
    }
  };

  const sorted = useMemo(() => sortCustomers(filtered, sortField, sortOrder), [filtered, sortField, sortOrder]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setCurrentPage(1); }, deps);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, currentPage, pageSize]);

  return { sorted, page, currentPage, setCurrentPage, totalPages, sortField, sortOrder, onSort };
}
