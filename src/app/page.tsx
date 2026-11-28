"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { ComingSoon } from "@/components/ComingSoon";
import { Dashboard } from "@/components/Dashboard";
import { Header } from "@/components/Header";
import { InventoryPage } from "@/components/InventoryPage";
import { ScanModal } from "@/components/ScanModal";
import { Sidebar } from "@/components/Sidebar";
import { resetInventory, updateInventory, useInventory } from "@/lib/inventory-store";
import { initialInventory } from "@/lib/sample-data";
import type { NavKey, NewInventoryItem } from "@/lib/types";

export default function Home() {
  const inventory = useInventory();
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [search, setSearch] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");

  const openScan = () => setScanOpen(true);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  };

  const saveItem = (item: NewInventoryItem) => {
    const saved = updateInventory((current) => [{ ...item, id: Date.now(), daysAgo: 0, status: "Draft" }, ...current]);
    setScanOpen(false);
    setActiveNav("inventory");
    showToast(saved ? "Saved to your inventory" : "Added, but this browser couldn't store it, so it will be gone after a reload");
  };

  const resetToSample = () => {
    if (!window.confirm("Remove the items you added and restore the sample inventory?")) return;
    resetInventory();
    showToast("Inventory reset to sample data");
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeNav={activeNav}
        onNavigate={setActiveNav}
        inventoryCount={inventory.length}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <div className="main-shell">
        <Header onScan={openScan} onMenu={() => setMobileOpen(true)} search={search} setSearch={setSearch} />
        <main className="page-content">
          {activeNav === "dashboard" ? (
            <Dashboard inventory={inventory} onScan={openScan} onNavigate={setActiveNav} />
          ) : activeNav === "inventory" ? (
            <InventoryPage
              inventory={inventory}
              search={search}
              onScan={openScan}
              onReset={inventory !== initialInventory ? resetToSample : undefined}
            />
          ) : (
            <ComingSoon page={activeNav} onScan={openScan} />
          )}
          {activeNav === "dashboard" && inventory.length > initialInventory.length && (
            <span className="sr-only">Your inventory now contains {inventory.length} items.</span>
          )}
        </main>
      </div>
      {scanOpen && <ScanModal onClose={() => setScanOpen(false)} onSave={saveItem} />}
      {toast && <div className="toast-message" role="status"><Check size={17} /> {toast}</div>}
    </div>
  );
}
