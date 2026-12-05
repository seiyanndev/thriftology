"use client";

import { AlertCircle, Check, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { createItem, deleteItem, setItemStatus, updateItem } from "@/lib/api";
import { signOut } from "@/lib/supabase";
import type { AppUser, InventoryItem, ItemActions, ItemDraft, NavKey } from "@/lib/types";
import { useInventory } from "@/lib/use-inventory";
import { ComingSoon } from "./ComingSoon";
import { Dashboard } from "./Dashboard";
import { Header } from "./Header";
import { InventoryPage } from "./InventoryPage";
import { ScanModal } from "./ScanModal";
import { Sidebar } from "./Sidebar";

/** null = closed; {} = scanning a new item; { editing } = editing an existing item. */
type ModalState = { editing?: InventoryItem } | null;

type Toast = { message: string; tone: "success" | "error" } | null;

const messageOf = (caught: unknown) => (caught instanceof Error ? caught.message : "Something went wrong. Try again.");

/** The signed-in app: sidebar, pages and dialogs, backed by the Thriftology API. */
export function Workspace({ user }: { user: AppUser }) {
  const inventory = useInventory();
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState<Toast>(null);

  const openScan = () => setModal({});

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    window.setTimeout(() => setToast(null), tone === "error" ? 6000 : 3200);
  };

  /** Errors propagate so the dialog can show them next to the form. */
  const saveItem = async (draft: ItemDraft) => {
    const editing = modal?.editing;
    if (editing) {
      const { failedPhotos } = await updateItem(editing, draft);
      setModal(null);
      showToast(
        failedPhotos ? `Saved, but ${failedPhotos} ${failedPhotos === 1 ? "photo" : "photos"} didn't upload` : "Changes saved",
        failedPhotos ? "error" : "success",
      );
    } else {
      const { failedPhotos } = await createItem(draft);
      setModal(null);
      setActiveNav("inventory");
      showToast(
        failedPhotos ? `Saved, but ${failedPhotos} ${failedPhotos === 1 ? "photo" : "photos"} didn't upload` : "Saved to your inventory",
        failedPhotos ? "error" : "success",
      );
    }
    await inventory.refresh();
  };

  const runAction = async (action: () => Promise<void>, success: string) => {
    try {
      await action();
      showToast(success);
      await inventory.refresh();
    } catch (caught) {
      showToast(messageOf(caught), "error");
    }
  };

  const itemActions: ItemActions = {
    onEdit: (item) => setModal({ editing: item }),
    onSetStatus: (item, status) => void runAction(() => setItemStatus(item.id, status), `Marked as ${status.toLowerCase()}`),
    onDelete: (item) => {
      if (!window.confirm(`Delete “${item.name}” from your inventory?`)) return;
      void runAction(() => deleteItem(item.id), "Item deleted");
    },
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (caught) {
      showToast(messageOf(caught), "error");
    }
  };

  const page = () => {
    if (inventory.status === "loading") {
      return (
        <div className="empty-state" role="status">
          <Loader2 size={23} className="spin" />
          <strong>Loading your inventory…</strong>
        </div>
      );
    }
    if (inventory.status === "error") {
      return (
        <div className="empty-state" role="alert">
          <AlertCircle size={23} />
          <strong>Couldn&apos;t load your inventory.</strong>
          <span>{inventory.error}</span>
          <button className="primary-button" onClick={() => void inventory.refresh()}><RefreshCw size={16} /> Try again</button>
        </div>
      );
    }
    if (activeNav === "dashboard") {
      return (
        <Dashboard
          inventory={inventory.items}
          stats={inventory.stats}
          user={user}
          onScan={openScan}
          onNavigate={setActiveNav}
          itemActions={itemActions}
        />
      );
    }
    if (activeNav === "inventory") {
      return <InventoryPage inventory={inventory.items} search={search} onScan={openScan} itemActions={itemActions} />;
    }
    return <ComingSoon page={activeNav} onScan={openScan} />;
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeNav={activeNav}
        onNavigate={setActiveNav}
        inventory={inventory.items}
        user={user}
        onSignOut={() => void handleSignOut()}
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
          {inventory.status === "ready" && inventory.error && (
            <div className="sync-banner" role="alert">
              <AlertCircle size={16} />
              <span>Couldn&apos;t refresh: {inventory.error}</span>
              <button className="text-button" onClick={() => void inventory.refresh()}>Retry</button>
            </div>
          )}
          {page()}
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
      {toast && (
        <div className={`toast-message ${toast.tone === "error" ? "toast-error" : ""}`} role={toast.tone === "error" ? "alert" : "status"}>
          {toast.tone === "error" ? <AlertCircle size={17} /> : <Check size={17} />} {toast.message}
        </div>
      )}
    </div>
  );
}
