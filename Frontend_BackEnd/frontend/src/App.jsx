import { useState } from "react";
import OverviewPage from "./pages/OverviewPage";
import CustomersDirectoryPage from "./pages/CustomersDirectoryPage";
import RiskInsightsPage from "./pages/RiskInsightsPage";
import CustomerDetail from "./pages/CustomerDetail";

/**
 * App root: tab navigation (Overview / Customers / Risk insights / Retention)
 * and the selected customer record.
 */
export default function App() {
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");

  // Tables pass (id, record); other callers pass the id alone.
  const selectCustomer = (id, record = null) => {
    setSelectedCustomer(record);
    setSelectedCustomerId(id);
  };

  const handleNavigate = (tab) => {
    setSelectedCustomerId(null);
    setSelectedCustomer(null);
    setActiveTab(tab);
  };

  const renderCurrentView = () => {
    if (selectedCustomerId) {
      return (
        <CustomerDetail
          customerId={selectedCustomerId}
          customer={selectedCustomer}
          activeTab={activeTab === "dashboard" ? "customers" : activeTab}
          onNavigate={handleNavigate}
          onBack={() => { setSelectedCustomerId(null); setSelectedCustomer(null); }}
        />
      );
    }
    if (activeTab === "customers" || activeTab === "retention") {
      return (
        <CustomersDirectoryPage
          key={activeTab}
          mode={activeTab}
          onSelectCustomer={selectCustomer}
          onNavigate={handleNavigate}
        />
      );
    }
    if (activeTab === "analytics") return <RiskInsightsPage onNavigate={handleNavigate} />;
    return <OverviewPage onSelectCustomer={selectCustomer} onNavigate={handleNavigate} />;
  };

  return (
    <div key={selectedCustomerId ? `detail-${selectedCustomerId}` : activeTab} className="viewContainer">
      {renderCurrentView()}
    </div>
  );
}
