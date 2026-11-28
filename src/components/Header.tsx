"use client";

import { Bell, BellOff, Camera, Menu, Search } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePopover } from "@/lib/use-popover";

const subscribeNever = () => () => {};
const detectApple = () => /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);

function NotificationsButton() {
  const { open, setOpen, rootRef, triggerRef } = usePopover();
  return (
    <div className="popover-anchor" ref={rootRef}>
      <button
        ref={triggerRef}
        className="icon-button notification-button"
        aria-label="Notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={18} />
      </button>
      {open && (
        <div className="popover-panel notifications-panel" role="dialog" aria-label="Notifications">
          <strong>Notifications</strong>
          <div className="popover-empty">
            <BellOff size={18} />
            <span>You&apos;re all caught up.</span>
            <small>Price drops, sales, and wishlist matches will show up here once accounts are connected.</small>
          </div>
        </div>
      )}
    </div>
  );
}

export function Header({
  onScan,
  onMenu,
  search,
  setSearch,
}: {
  onScan: () => void;
  onMenu: () => void;
  search: string;
  setSearch: (value: string) => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  // Server render assumes Apple; the browser corrects it after hydration.
  const isApple = useSyncExternalStore(subscribeNever, detectApple, () => true);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="topbar">
      <button className="icon-button mobile-menu-button" onClick={onMenu} aria-label="Open menu">
        <Menu size={20} />
      </button>
      <div className="top-search">
        <Search size={17} />
        <input
          ref={searchRef}
          aria-label="Search inventory"
          aria-keyshortcuts={isApple ? "Meta+K" : "Control+K"}
          placeholder="Search your inventory..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <kbd aria-hidden="true">{isApple ? "⌘ K" : "Ctrl K"}</kbd>
      </div>
      <div className="topbar-actions">
        <span className="topbar-date">Today</span>
        <NotificationsButton />
        <button className="primary-button top-scan-button" onClick={onScan}>
          <Camera size={16} /> Scan item
        </button>
      </div>
    </header>
  );
}
