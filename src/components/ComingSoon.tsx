"use client";

import { BarChart3, Camera, CircleHelp, Heart, type LucideIcon } from "lucide-react";
import type { NavKey } from "@/lib/types";

const content: Partial<Record<NavKey, { icon: LucideIcon; title: string; description: string }>> = {
  insights: {
    icon: BarChart3,
    title: "Your next smart move starts here.",
    description: "Market demand, sell-through trends, and profit insights will live here as soon as your sales data is connected.",
  },
  wishlist: {
    icon: Heart,
    title: "Keep an eye out for the good stuff.",
    description: "Save the brands and styles you want to find. Wishlist matching is on the roadmap.",
  },
  help: {
    icon: CircleHelp,
    title: "We’re here to help.",
    description: "Support and getting-started guides are coming soon.",
  },
};

export function ComingSoon({ page, onScan }: { page: NavKey; onScan: () => void }) {
  const selected = content[page] ?? content.insights!;
  const Icon = selected.icon;
  return (
    <div className="coming-soon">
      <div className="coming-icon"><Icon size={23} /></div>
      <span className="section-kicker">A GOOD THING IS TAKING SHAPE</span>
      <h1>{selected.title}</h1>
      <p>{selected.description}</p>
      <button className="primary-button" onClick={onScan}><Camera size={16} /> Scan an item</button>
      <span className="coming-note">This preview is just the beginning of Thriftology.</span>
    </div>
  );
}
