"use client";

import { Bell, Camera, Menu, Search } from "lucide-react";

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
  return (
    <header className="topbar">
      <button className="icon-button mobile-menu-button" onClick={onMenu} aria-label="Open menu">
        <Menu size={20} />
      </button>
      <div className="top-search">
        <Search size={17} />
        <input
          aria-label="Search inventory"
          placeholder="Search your inventory..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <kbd>⌘ K</kbd>
      </div>
      <div className="topbar-actions">
        <span className="topbar-date">Today</span>
        <button className="icon-button notification-button" aria-label="Notifications">
          <Bell size={18} />
          <span />
        </button>
        <button className="primary-button top-scan-button" onClick={onScan}>
          <Camera size={16} /> Scan item
        </button>
      </div>
    </header>
  );
}
