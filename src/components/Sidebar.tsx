"use client";

import {
  ArrowRight,
  BarChart3,
  Boxes,
  CircleHelp,
  Heart,
  LayoutDashboard,
  LogOut,
  Shirt,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import type { AppUser, InventoryItem, NavKey } from "@/lib/types";

const navigation: { label: string; icon: LucideIcon; key: NavKey }[] = [
  { label: "Dashboard", icon: LayoutDashboard, key: "dashboard" },
  { label: "Inventory", icon: Boxes, key: "inventory" },
  { label: "Insights", icon: BarChart3, key: "insights" },
  { label: "Wishlist", icon: Heart, key: "wishlist" },
];

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase()).join("") || "?";
}

/** Average of asking price ÷ purchase price, for items with a purchase price. */
function averageMarkup(items: InventoryItem[]): number | null {
  const priced = items.filter((item) => item.boughtPrice > 0);
  if (!priced.length) return null;
  return priced.reduce((sum, item) => sum + (item.soldPrice ?? item.askingPrice) / item.boughtPrice, 0) / priced.length;
}

export function Sidebar({
  activeNav,
  onNavigate,
  inventory,
  user,
  onSignOut,
  mobileOpen,
  onClose,
}: {
  activeNav: NavKey;
  onNavigate: (key: NavKey) => void;
  inventory: InventoryItem[];
  user: AppUser;
  onSignOut: () => void;
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const markup = averageMarkup(inventory);

  return (
    <>
      {mobileOpen && <button className="sidebar-backdrop" onClick={onClose} aria-label="Close menu" />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Shirt size={19} strokeWidth={2.2} /></div>
          <div>
            <span className="brand-name">thriftology</span>
            <span className="brand-caption">Reseller studio</span>
          </div>
          <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-avatar">{initials(user.firstName)}</div>
          <span className="workspace-copy">
            <strong>{user.firstName}&apos;s inventory</strong>
            <small>Personal workspace</small>
          </span>
        </div>

        <span className="nav-section-label">Workspace</span>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ label, icon: Icon, key }) => (
            <button
              key={key}
              className={`nav-link ${activeNav === key ? "nav-link-active" : ""}`}
              onClick={() => {
                onNavigate(key);
                onClose();
              }}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {key === "inventory" && <span className="nav-count">{inventory.length}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-tip">
          <div className="tip-icon"><Sparkles size={16} /></div>
          <strong>{markup === null ? `Welcome, ${user.firstName}.` : `Good eye, ${user.firstName}.`}</strong>
          <p>
            {markup === null
              ? "Scan your first find to start tracking what it's worth."
              : `Your finds are priced at ${markup.toFixed(1)}× what you paid, on average.`}
          </p>
          <button onClick={() => onNavigate("insights")}>
            View your insights <ArrowRight size={14} />
          </button>
        </div>

        <div className="sidebar-bottom">
          <button className="nav-link" onClick={() => onNavigate("help")}>
            <CircleHelp size={18} strokeWidth={1.8} /><span>Help & support</span>
          </button>
          <div className="profile-button">
            <div className="profile-photo">{initials(user.name)}</div>
            <span className="workspace-copy">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
            <button className="icon-button profile-sign-out" onClick={onSignOut} aria-label="Sign out" title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
