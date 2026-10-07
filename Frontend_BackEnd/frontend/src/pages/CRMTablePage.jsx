import { useEffect, useState, useCallback, useMemo } from "react";
import { UserPlus, Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import { listCustomers } from "../api/client";
import CRMTable from "../components/CRMTable/CRMTable";
import Sidebar from "../components/Sidebar/Sidebar";
import StatCard from "../components/StatCard/StatCard";
import AIInsightPanel from "../components/AIInsightPanel/AIInsightPanel";
import ErrorBanner from "../components/ErrorBanner/ErrorBanner";
import { TableSkeleton } from "../components/Skeleton/Skeleton";
import AddCustomerModal from "../components/AddCustomerModal/AddCustomerModal";
import { ProbabilityHistogram } from "../components/Charts/Charts";
import { sortCustomers, monthlyCharge } from "../utils/customers";
import styles from "./Page.module.css";

const PAGE_SIZE = 15;

/**
 * Dashboard: portfolio KPIs, probability distribution, and the priority retention queue.
 */
export default function CRMTablePage({ onSelectCustomer, onNavigate }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState("churn_probability");
  const [sortOrder, setSortOrder] = useState("desc");

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCustomers(await listCustomers());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const handleStatusChanged = useCallback((updated) => {
    setCustomers((prev) => prev.map((c) => (c.customer_id === updated.customer_id ? updated : c)));
  }, []);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder(field === "churn_probability" || field === "risk_tier" ? "desc" : "asc");
    }
  };

  const filteredCustomers = useMemo(() => {
    const q = searchTerm.toLowerCase();
    const list = customers.filter((c) => {
      const matchesSearch = c.customer_id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
      const matchesRisk = riskFilter === "All" || c.risk_tier.toLowerCase() === riskFilter.toLowerCase();
      return matchesSearch && matchesRisk;
    });
    return sortCustomers(list, sortField, sortOrder);
  }, [customers, searchTerm, riskFilter, sortField, sortOrder]);

  useEffect(() => { setCurrentPage(1); }, [searchTerm, riskFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredCustomers.slice(start, start + PAGE_SIZE);
  }, [filteredCustomers, currentPage]);

  const stats = useMemo(() => {
    const total = customers.length;
    const highCustomers = customers.filter((c) => c.risk_tier?.toLowerCase() === "high");
    const high = highCustomers.length;
    const notContacted = customers.filter((c) => c.retention_status === "not_contacted").length;
    const resolved = customers.filter((c) => c.retention_status === "resolved").length;
    const avgProb = total ? customers.reduce((a, c) => a + (c.churn_probability || 0), 0) / total : 0;
    const rawAtRiskRev = highCustomers.reduce((a, c) => a + monthlyCharge(c) * (c.churn_probability || 0), 0);
    return { total, high, notContacted, resolved, avgProb, atRiskRevenueK: (rawAtRiskRev / 1000).toFixed(1) };
  }, [customers]);

  const ready = !loading && !error;

  return (
    <div className={styles.shell}>
      <Sidebar activeTab="dashboard" onTabSelect={onNavigate} />

      <div className={styles.main}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Dashboard</h1>
            <p className={styles.subtitle}>
              Churn risk across {stats.total.toLocaleString()} customers, and the retention work still open.
            </p>
          </div>
          <div className={styles.actions}>
            <button className="btn btnPrimary" onClick={() => setIsAddModalOpen(true)}>
              <UserPlus size={15} /> Add customer
            </button>
          </div>
        </header>

        <AddCustomerModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={async (newCustomerId) => {
            setIsAddModalOpen(false);
            await fetchCustomers();
            onSelectCustomer(newCustomerId);
          }}
        />

        {ready && (
          <div className={styles.kpis}>
            <StatCard title="Customers analysed" value={stats.total} />
            <StatCard
              title="High-risk customers"
              value={stats.high}
              tone="high"
              note={`${stats.total ? ((stats.high / stats.total) * 100).toFixed(1) : "0.0"}% of customers`}
            />
            <StatCard title="Average churn probability" value={`${(stats.avgProb * 100).toFixed(1)}%`} note="Across all customers" />
            <StatCard
              title="Monthly revenue at risk"
              value={`$${stats.atRiskRevenueK}K`}
              note="High-risk, probability-weighted"
            />
            <StatCard
              title="Awaiting outreach"
              value={stats.notContacted}
              note={`${stats.resolved.toLocaleString()} resolved`}
            />
          </div>
        )}

        <div className={styles.withRail}>
          <div className={styles.col}>
            {ready && stats.high > 0 && (
              <div className={styles.notice}>
                <div>
                  <p className={styles.noticeTitle}>
                    {stats.high.toLocaleString()} high-risk customers need active outreach
                  </p>
                  <p className={styles.noticeText}>
                    About ${stats.atRiskRevenueK}K of monthly recurring revenue is exposed.
                  </p>
                </div>
                <button className="btn" onClick={() => onNavigate && onNavigate("customers")}>
                  Open directory
                </button>
              </div>
            )}

            {ready && customers.length > 0 && (
              <section className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 className={styles.sectionTitle}>Churn probability distribution</h2>
                  <span className={styles.sectionNote}>Customers per 10% band</span>
                </div>
                <ProbabilityHistogram values={customers.map((c) => c.churn_probability)} />
              </section>
            )}

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.sectionTitle}>Priority queue</h2>
                <span className={styles.sectionNote}>Select a customer to see the explanation and draft outreach</span>
              </div>

              {ready && (
                <div className={styles.toolbar}>
                  <div className={styles.search}>
                    <span className={styles.searchIcon}><Search size={14} /></span>
                    <input
                      type="text"
                      placeholder="Search by name or customer ID"
                      aria-label="Search customers"
                      className={styles.searchInput}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                      <button className={styles.clearSearch} onClick={() => setSearchTerm("")} aria-label="Clear search">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <label className={styles.filter}>
                    Risk
                    <select className={styles.select} value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}>
                      <option value="All">All</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </label>
                </div>
              )}

              {loading && <TableSkeleton rows={6} />}
              {error && <ErrorBanner message={error} onRetry={fetchCustomers} />}

              {ready && customers.length === 0 && (
                <p className={styles.empty}>
                  No customers yet. Run <code>python seed.py</code> in the backend to load demo data, or add a customer.
                </p>
              )}

              {ready && filteredCustomers.length === 0 && customers.length > 0 && (
                <p className={styles.empty}>
                  No customers match the current search and filter. Clear the search or set Risk to All.
                </p>
              )}

              {ready && paginatedCustomers.length > 0 && (
                <>
                  <CRMTable
                    customers={paginatedCustomers}
                    onSelectCustomer={onSelectCustomer}
                    onStatusChanged={handleStatusChanged}
                    sortField={sortField}
                    sortOrder={sortOrder}
                    onSort={handleSort}
                  />
                  <div className={styles.pagination}>
                    <span>
                      {((currentPage - 1) * PAGE_SIZE) + 1}-{Math.min(currentPage * PAGE_SIZE, filteredCustomers.length)} of{" "}
                      {filteredCustomers.length.toLocaleString()} customers
                    </span>
                    <div className={styles.pageButtons}>
                      <button className={styles.pageBtn} disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
                        <ChevronLeft size={14} /> Previous
                      </button>
                      <span>Page {currentPage} of {totalPages}</span>
                      <button className={styles.pageBtn} disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>
                        Next <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </div>

          <AIInsightPanel customers={customers} />
        </div>
      </div>
    </div>
  );
}
