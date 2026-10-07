import { useMemo, useState } from "react";
import { UserPlus, Search, SearchX, Users, X } from "lucide-react";
import AppShell from "../components/AppShell/AppShell";
import PageHeader from "../components/PageHeader/PageHeader";
import CRMTable from "../components/CRMTable/CRMTable";
import StatCard from "../components/StatCard/StatCard";
import RiskSummary from "../components/RiskSummary/RiskSummary";
import RecentActivity from "../components/RecentActivity/RecentActivity";
import ErrorBanner from "../components/ErrorBanner/ErrorBanner";
import EmptyState from "../components/EmptyState/EmptyState";
import Pagination from "../components/Pagination/Pagination";
import { Skeleton, TableSkeleton } from "../components/Skeleton/Skeleton";
import AddCustomerModal from "../components/AddCustomerModal/AddCustomerModal";
import useCustomers from "../hooks/useCustomers";
import useTableControls from "../hooks/useTableControls";
import { needsAttention } from "../utils/customers";
import styles from "./Page.module.css";

const PAGE_SIZE = 10;

/** Overview: portfolio at a glance, the customers who need attention, and recent retention activity. */
export default function OverviewPage({ onSelectCustomer, onNavigate }) {
  const { customers, loading, error, refresh, replaceCustomer, ready } = useCustomers();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");

  const attention = useMemo(() => customers.filter(needsAttention), [customers]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return attention.filter((c) => {
      const matchesSearch = c.customer_id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
      const matchesRisk = riskFilter === "All" || c.risk_tier.toLowerCase() === riskFilter.toLowerCase();
      return matchesSearch && matchesRisk;
    });
  }, [attention, searchTerm, riskFilter]);

  const table = useTableControls(filtered, PAGE_SIZE, [searchTerm, riskFilter]);

  const stats = useMemo(() => {
    const total = customers.length;
    const count = (t) => customers.filter((c) => c.risk_tier?.toLowerCase() === t).length;
    const avg = total ? customers.reduce((a, c) => a + (c.churn_probability || 0), 0) / total : 0;
    const share = (n) => (total ? `${((n / total) * 100).toFixed(1)}% of customers` : undefined);
    const high = count("high"), medium = count("medium"), low = count("low");
    return { total, high, medium, low, avg, highNote: share(high), mediumNote: share(medium), lowNote: share(low) };
  }, [customers]);

  return (
    <AppShell activeTab="dashboard" onNavigate={onNavigate}>
      <PageHeader
        title="Retention overview"
        description="Monitor customer risk, understand why customers may leave, and prioritize retention efforts."
        actions={
          <button className="btn btnPrimary" onClick={() => setIsAddModalOpen(true)}>
            <UserPlus size={16} /> Add customer
          </button>
        }
      />

      <AddCustomerModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={async (newCustomerId) => {
          setIsAddModalOpen(false);
          await refresh();
          onSelectCustomer(newCustomerId);
        }}
      />

      <section aria-label="Portfolio at a glance">
        <h2 className={styles.sectionLabel}>Portfolio at a glance</h2>
        <div className={styles.kpis} style={{ marginTop: 10 }}>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} style={{ padding: "16px 20px" }}>
                <Skeleton height="14px" width="60%" />
                <Skeleton height="28px" width="40%" style={{ marginTop: 10 }} />
              </div>
            ))
          ) : (
            <>
              <StatCard title="Total customers" value={stats.total} />
              <StatCard title="High-risk customers" value={stats.high} tone="high" note={stats.highNote} />
              <StatCard title="Medium-risk customers" value={stats.medium} tone="warn" note={stats.mediumNote} />
              <StatCard title="Low-risk customers" value={stats.low} tone="good" note={stats.lowNote} />
              <StatCard title="Average churn probability" value={`${(stats.avg * 100).toFixed(1)}%`} note="Across all customers" />
            </>
          )}
        </div>
      </section>

      <section className={styles.panel} aria-label="Customers needing attention">
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.panelTitle}>Customers needing attention</h2>
              <p className={styles.panelNote}>High and medium risk customers with retention work still open</p>
            </div>
            <button className={styles.linkBtn} onClick={() => onNavigate("customers")}>View all customers</button>
          </div>

          {ready && attention.length > 0 && (
            <div className={styles.toolbar} style={{ marginTop: 14, borderTop: "1px solid var(--line)" }}>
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
                </select>
              </label>
              <span className={styles.resultCount}>{filtered.length.toLocaleString()} customers</span>
            </div>
          )}

          {loading && <div style={{ marginTop: 14 }}><TableSkeleton rows={6} /></div>}
          {error && <ErrorBanner title="We couldn't load customer information." message={error} onRetry={refresh} />}

          {ready && customers.length === 0 && (
            <EmptyState icon={Users} title="No customers yet" action={
              <button className="btn btnPrimary" onClick={() => setIsAddModalOpen(true)}>Add customer</button>
            }>
              Add a customer to see their churn prediction, or run <code>python seed.py</code> in the backend to load sample data.
            </EmptyState>
          )}

          {ready && customers.length > 0 && attention.length === 0 && (
            <EmptyState icon={Users} title="No customers need attention right now">
              Every high and medium risk customer has been retained.
            </EmptyState>
          )}

          {ready && attention.length > 0 && filtered.length === 0 && (
            <EmptyState icon={SearchX} title="No customers match your current filters."
              action={<button className="btn" onClick={() => { setSearchTerm(""); setRiskFilter("All"); }}>Clear filters</button>}>
              Try a different name or customer ID, or show all risk levels.
            </EmptyState>
          )}

          {ready && table.page.length > 0 && (
            <>
              <CRMTable
                customers={table.page}
                onSelectCustomer={onSelectCustomer}
                onStatusChanged={replaceCustomer}
                sortField={table.sortField}
                sortOrder={table.sortOrder}
                onSort={table.onSort}
              />
              <Pagination
                currentPage={table.currentPage}
                totalPages={table.totalPages}
                pageSize={PAGE_SIZE}
                total={filtered.length}
                onPageChange={table.setCurrentPage}
              />
            </>
          )}
      </section>

      {ready && customers.length > 0 && (
        <div className={styles.twoCol}>
          <RiskSummary customers={customers} />
          <RecentActivity customers={customers} onSelectCustomer={onSelectCustomer} />
        </div>
      )}
    </AppShell>
  );
}
