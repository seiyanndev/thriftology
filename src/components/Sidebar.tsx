"use client";

import {
  ArrowRight,
  BarChart3,
  Boxes,
  ChevronDown,
  CircleHelp,
  Heart,
  LayoutDashboard,
  MoreHorizontal,
  Shirt,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import type { NavKey } from "@/lib/types";

const navigation: { label: string; icon: LucideIcon; key: NavKey }[] = [
  { label: "Dashboard", icon: LayoutDashboard, key: "dashboard" },
  { label: "Inventory", icon: Boxes, key: "inventory" },
  { label: "Insights", icon: BarChart3, key: "insights" },
  { label: "Wishlist", icon: Heart, key: "wishlist" },
];

export function Sidebar({
  activeNav,
  onNavigate,
  inventoryCount,
  mobileOpen,
  onClose,
}: {
  activeNav: NavKey;
  onNavigate: (key: NavKey) => void;
  inventoryCount: number;
  mobileOpen: boolean;
  onClose: () => void;
}) {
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

        <button className="workspace-switcher">
          <div className="workspace-avatar">S</div>
          <span className="workspace-copy">
            <strong>Second Story</strong>
            <small>Personal workspace</small>
          </span>
          <ChevronDown size={16} className="muted-icon" />
        </button>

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
              {key === "inventory" && <span className="nav-count">{inventoryCount}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-tip">
          <div className="tip-icon"><Sparkles size={16} /></div>
          <strong>Good eye, Alex.</strong>
          <p>Your finds are averaging 3.2× their cost this month.</p>
          <button onClick={() => onNavigate("insights")}>
            View your insights <ArrowRight size={14} />
          </button>
        </div>

        <div className="sidebar-bottom">
          <button className="nav-link" onClick={() => onNavigate("help")}>
            <CircleHelp size={18} strokeWidth={1.8} /><span>Help & support</span>
          </button>
          <button className="profile-button">
            <div className="profile-photo">AM</div>
            <span className="workspace-copy">
              <strong>Alex Morgan</strong>
              <small>Pro seller</small>
            </span>
            <MoreHorizontal size={19} className="muted-icon" />
          </button>
        </div>
      </aside>
    </>
  );
}
