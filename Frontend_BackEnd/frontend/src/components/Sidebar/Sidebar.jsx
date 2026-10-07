import { useState, useEffect } from "react";
import { LayoutDashboard, Users, BarChart3, HeartHandshake, X } from "lucide-react";
import LogoIcon from "../LogoIcon/LogoIcon";
import { getHealthCheck } from "../../api/client";
import styles from "./Sidebar.module.css";

export const NAV = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "customers", label: "Customers", icon: Users },
  { id: "analytics", label: "Risk insights", icon: BarChart3 },
  { id: "retention", label: "Retention", icon: HeartHandshake },
];

/**
 * Primary navigation. `activeTab` is one of the NAV ids.
 * On small screens the sidebar is a drawer controlled by `open` / `onClose`.
 */
export default function Sidebar({ activeTab = "dashboard", onNavigate, open = false, onClose }) {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const checkStatus = async () => {
      try {
        const data = await getHealthCheck();
        if (isMounted) setIsOnline(data && data.status === "ok");
      } catch {
        if (isMounted) setIsOnline(false);
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 10000);
    return () => { isMounted = false; clearInterval(interval); };
  }, []);

  const handleNavClick = (id) => {
    if (onNavigate) onNavigate(id);
    if (onClose) onClose();
  };

  return (
    <aside className={`${styles.sidebar} ${open ? styles.open : ""}`} aria-label="Sidebar">
      <div className={styles.brand}>
        <LogoIcon size={26} />
        <div className={styles.brandText}>
          <span className={styles.brandTitle}>Neural Nexus</span>
          <span className={styles.brandSub}>Customer retention</span>
        </div>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close navigation">
          <X size={18} />
        </button>
      </div>

      <nav className={styles.nav} aria-label="Primary">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`${styles.navItem} ${activeTab === id ? styles.active : ""}`}
            aria-current={activeTab === id ? "page" : undefined}
            onClick={() => handleNavClick(id)}
          >
            <Icon size={17} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className={styles.footer}>
        <span className={`${styles.dot} ${isOnline ? styles.dotOnline : styles.dotOffline}`} />
        <div>
          <span className={styles.statusLabel}>Prediction service</span>
          <span className={styles.statusValue}>{isOnline ? "Connected" : "Unreachable"}</span>
        </div>
      </div>
    </aside>
  );
}
