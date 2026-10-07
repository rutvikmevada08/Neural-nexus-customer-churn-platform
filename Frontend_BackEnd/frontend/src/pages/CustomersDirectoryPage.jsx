import { useMemo, useState } from "react";
import { UserPlus, Search, Download, SearchX, Users, X } from "lucide-react";
import AppShell from "../components/AppShell/AppShell";
import PageHeader from "../components/PageHeader/PageHeader";
import CRMTable from "../components/CRMTable/CRMTable";
import ErrorBanner from "../components/ErrorBanner/ErrorBanner";
import EmptyState from "../components/EmptyState/EmptyState";
import Pagination from "../components/Pagination/Pagination";
import { TableSkeleton } from "../components/Skeleton/Skeleton";
import AddCustomerModal from "../components/AddCustomerModal/AddCustomerModal";
import { useToast } from "../components/Toast/ToastContext";
import useCustomers from "../hooks/useCustomers";
import useTableControls from "../hooks/useTableControls";
import { STATUS_OPTIONS } from "../utils/customers";
import styles from "./Page.module.css";
import tabStyles from "./StatusTabs.module.css";

const PAGE_SIZE = 25;
const OPEN_STATUSES = ["not_contacted", "email_sent", "call_scheduled"];

const COPY = {
  customers: {
    tab: "customers",
    title: "Customers",
    description: "Search every customer, filter by risk, segment or status, and open a record to see why they may leave.",
  },
  retention: {
    tab: "retention",
    title: "Retention",
    description: "Track outreach for customers at risk, from first contact through to a retained customer.",
  },
};

/**
 * Customer list. mode="customers" is the full directory; mode="retention" is the same list
 * organised by retention status, with open work shown first.
 */
export default function CustomersDirectoryPage({ mode = "customers", onSelectCustomer, onNavigate }) {
  const copy = COPY[mode];
  const isRetention = mode === "retention";
  const { customers, loading, error, refresh, replaceCustomer, ready } = useCustomers();
  const { addToast } = useToast();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");
  const [segmentFilter, setSegmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState(isRetention ? "open" : "All");

  const availableSegments = useMemo(() => {
    const set = new Set();
    customers.forEach((c) => { if (c.segment_name) set.add(c.segment_name); });
    return Array.from(set).sort();
  }, [customers]);

  const statusCounts = useMemo(() => {
    const counts = { open: 0 };
    customers.forEach((c) => {
      counts[c.retention_status] = (counts[c.retention_status] || 0) + 1;
      if (OPEN_STATUSES.includes(c.retention_status)) counts.open += 1;
    });
    return counts;
  }, [customers]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return customers.filter((c) => {
      const matchesSearch = c.customer_id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
      const matchesRisk = riskFilter === "All" || c.risk_tier.toLowerCase() === riskFilter.toLowerCase();
      const matchesSegment = segmentFilter === "All" || c.segment_name === segmentFilter;
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "open" ? OPEN_STATUSES.includes(c.retention_status) : c.retention_status === statusFilter);
      return matchesSearch && matchesRisk && matchesSegment && matchesStatus;
    });
  }, [customers, searchTerm, riskFilter, segmentFilter, statusFilter]);

  const table = useTableControls(filtered, PAGE_SIZE, [searchTerm, riskFilter, segmentFilter, statusFilter]);

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      addToast("There are no customers to export with the current filters.", "error");
      return;
    }
    const headers = ["Customer ID", "Name", "Risk Tier", "Churn Probability", "Segment Name", "Retention Status", "Last Contacted At"];
    const rows = filtered.map((c) => [
      c.customer_id,
      `"${c.name}"`,
      c.risk_tier,
      c.churn_probability,
      `"${c.segment_name}"`,
      c.retention_status,
      c.last_contacted_at || "Not Contacted",
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `neural_nexus_customers_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`Exported ${filtered.length.toLocaleString()} customers to CSV.`, "success");
  };

  const defaultStatus = isRetention ? "open" : "All";
  const filtersActive = searchTerm || riskFilter !== "All" || segmentFilter !== "All" || statusFilter !== defaultStatus;
  const clearFilters = () => {
    setSearchTerm(""); setRiskFilter("All"); setSegmentFilter("All"); setStatusFilter(defaultStatus);
  };

  const tabs = [
    ["open", "Open", statusCounts.open || 0],
    ...STATUS_OPTIONS.map(([value, label]) => [value, label, statusCounts[value] || 0]),
  ];

  return (
    <AppShell activeTab={copy.tab} onNavigate={onNavigate}>
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <>
            <button className="btn" onClick={handleExportCSV}>
              <Download size={16} /> Export CSV
            </button>
            <button className="btn btnPrimary" onClick={() => setIsAddModalOpen(true)}>
              <UserPlus size={16} /> Add customer
            </button>
          </>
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

      <section className={styles.panel}>
        {isRetention && ready && customers.length > 0 && (
          <div className={tabStyles.tabs} role="tablist" aria-label="Retention status">
            {tabs.map(([value, label, count]) => (
              <button
                key={value}
                role="tab"
                aria-selected={statusFilter === value}
                className={`${tabStyles.tab} ${statusFilter === value ? tabStyles.tabActive : ""}`}
                onClick={() => setStatusFilter(value)}
              >
                {label} <span className={tabStyles.count}>{count.toLocaleString()}</span>
              </button>
            ))}
          </div>
        )}

        {ready && customers.length > 0 && (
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

            <div className={styles.filters}>
              <label className={styles.filter}>
                Risk
                <select className={styles.select} value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}>
                  <option value="All">All</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </label>
              <label className={styles.filter}>
                Segment
                <select className={styles.select} value={segmentFilter} onChange={(e) => setSegmentFilter(e.target.value)}>
                  <option value="All">All</option>
                  {availableSegments.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              {!isRetention && (
                <label className={styles.filter}>
                  Status
                  <select className={styles.select} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="All">All</option>
                    {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              )}
              {filtersActive && <button className={styles.linkBtn} onClick={clearFilters}>Clear filters</button>}
            </div>

            <span className={styles.resultCount}>
              {filtered.length.toLocaleString()} {filtersActive ? "matching" : "customers"}
            </span>
          </div>
        )}

        {loading && <TableSkeleton rows={10} />}
        {error && <ErrorBanner title="We couldn't load customer information." message={error} onRetry={refresh} />}

        {ready && customers.length === 0 && (
          <EmptyState icon={Users} title="No customers yet" action={
            <button className="btn btnPrimary" onClick={() => setIsAddModalOpen(true)}>Add customer</button>
          }>
            Add a customer to see their churn prediction, or run <code>python seed.py</code> in the backend to load sample data.
          </EmptyState>
        )}

        {ready && filtered.length === 0 && customers.length > 0 && (
          <EmptyState icon={SearchX} title="No customers match your current filters."
            action={<button className="btn" onClick={clearFilters}>Clear filters</button>}>
            Try a different search, or widen the risk, segment or status filters.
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
    </AppShell>
  );
}
