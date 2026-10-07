import { useState, useEffect } from "react";
import { Menu } from "lucide-react";
import Sidebar from "../Sidebar/Sidebar";
import LogoIcon from "../LogoIcon/LogoIcon";
import styles from "./AppShell.module.css";

/** Page frame: sidebar, a compact top bar on small screens, and the content area. */
export default function AppShell({ activeTab, onNavigate, children }) {
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e) => { if (e.key === "Escape") setNavOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [navOpen]);

  return (
    <div className={styles.shell}>
      <Sidebar activeTab={activeTab} onNavigate={onNavigate} open={navOpen} onClose={() => setNavOpen(false)} />
      {navOpen && <div className={styles.scrim} onClick={() => setNavOpen(false)} aria-hidden="true" />}

      <div className={styles.body}>
        <div className={styles.topbar}>
          <button className={styles.menuBtn} onClick={() => setNavOpen(true)} aria-label="Open navigation">
            <Menu size={20} />
          </button>
          <LogoIcon size={22} />
          <span className={styles.topTitle}>Neural Nexus</span>
        </div>
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
