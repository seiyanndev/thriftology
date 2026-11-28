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
import type { InventoryItem, ItemActions, NavKey, NewInventoryItem } from "@/lib/types";

const NOT_STORED = "this browser couldn't store it, so it will be gone after a reload";

/** null = closed; {} = scanning a new item; { editing } = editing an existing item. */
type ModalState = { editing?: InventoryItem } | null;

export default function Home() {
  const inventory = useInventory();
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");

  const openScan = () => setModal({});

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  };

  const saveItem = (item: NewInventoryItem) => {
    const editing = modal?.editing;
    setModal(null);
    if (editing) {
      const saved = updateInventory((current) =>
        current.map((existing) => (existing.id === editing.id ? { ...existing, ...item } : existing)),
      );
      showToast(saved ? "Changes saved" : `Changes applied, but ${NOT_STORED}`);
      return;
    }
    const saved = updateInventory((current) => [{ ...item, id: Date.now(), daysAgo: 0, status: "Draft" }, ...current]);
    setActiveNav("inventory");
    showToast(saved ? "Saved to your inventory" : `Added, but ${NOT_STORED}`);
  };

  const itemActions: ItemActions = {
    onEdit: (item) => setModal({ editing: item }),
    onSetStatus: (item, status) => {
      const saved = updateInventory((current) =>
        current.map((existing) => (existing.id === item.id ? { ...existing, status } : existing)),
      );
      showToast(saved ? `Marked as ${status.toLowerCase()}` : `Status changed, but ${NOT_STORED}`);
    },
    onDelete: (item) => {
      if (!window.confirm(`Delete “${item.name}” from your inventory?`)) return;
      const saved = updateInventory((current) => current.filter((existing) => existing.id !== item.id));
      showToast(saved ? "Item deleted" : `Deleted, but ${NOT_STORED}`);
    },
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
        <Header
          onScan={openScan}
          onMenu={() => setMobileOpen(true)}
          search={search}
          setSearch={(value) => {
            setSearch(value);
            // Search only filters the inventory page, so take the user there as they type.
            if (value && activeNav !== "inventory") setActiveNav("inventory");
          }}
        />
        <main className="page-content">
          {activeNav === "dashboard" ? (
            <Dashboard inventory={inventory} onScan={openScan} onNavigate={setActiveNav} itemActions={itemActions} />
          ) : activeNav === "inventory" ? (
            <InventoryPage
              inventory={inventory}
              search={search}
              onScan={openScan}
              onReset={inventory !== initialInventory ? resetToSample : undefined}
              itemActions={itemActions}
            />
          ) : (
            <ComingSoon page={activeNav} onScan={openScan} />
          )}
          {activeNav === "dashboard" && inventory.length > initialInventory.length && (
            <span className="sr-only">Your inventory now contains {inventory.length} items.</span>
          )}
        </main>
      </div>
      {modal && (
        <ScanModal
          key={modal.editing?.id ?? "new"}
          editing={modal.editing}
          onClose={() => setModal(null)}
          onSave={saveItem}
        />
      )}
      {toast && <div className="toast-message" role="status"><Check size={17} /> {toast}</div>}
    </div>
  );
}
