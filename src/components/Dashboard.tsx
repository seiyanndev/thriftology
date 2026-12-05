"use client";

import {
  ArrowRight,
  Camera,
  Clock3,
  Heart,
  MoreHorizontal,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Tag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { peso } from "@/lib/format";
import { insightImage } from "@/lib/sample-data";
import type { AppUser, InventoryItem, InventoryStats, ItemActions, NavKey } from "@/lib/types";
import { InventoryCard } from "./InventoryCard";
import { MetricCard } from "./MetricCard";
import { PageFooter } from "./PageFooter";
import { ProductImage } from "./ProductImage";

const DAY_MS = 86_400_000;

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

/** Sales per day for the last 7 days, oldest first, from items marked sold. */
function salesByDay(items: InventoryItem[]): { label: string; total: number }[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, index) => {
    const start = new Date(today.getTime() - (6 - index) * DAY_MS);
    const end = start.getTime() + DAY_MS;
    const total = items
      .filter((item) => item.soldAt && item.soldPrice !== null)
      .filter((item) => {
        const soldAt = new Date(item.soldAt as string).getTime();
        return soldAt >= start.getTime() && soldAt < end;
      })
      .reduce((sum, item) => sum + (item.soldPrice ?? 0), 0);
    return { label: start.toLocaleDateString(undefined, { weekday: "short" }), total };
  });
}

function averageDaysToSell(items: InventoryItem[]): number | null {
  const sold = items.filter((item) => item.soldAt);
  if (!sold.length) return null;
  const totalDays = sold.reduce(
    (sum, item) => sum + Math.max(0, new Date(item.soldAt as string).getTime() - new Date(item.createdAt).getTime()) / DAY_MS,
    0,
  );
  return Math.round(totalDays / sold.length);
}

function topCategory(items: InventoryItem[]): { name: string; count: number } | null {
  const counts = new Map<string, number>();
  items.forEach((item) => counts.set(item.category, (counts.get(item.category) ?? 0) + 1));
  const [name, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  return name ? { name, count: count as number } : null;
}

function SalesChart({ days }: { days: { label: string; total: number }[] }) {
  const max = Math.max(...days.map((day) => day.total));
  const ceiling = max > 0 ? max : 1;
  const points = days.map((day, index) => [(index / (days.length - 1)) * 700, 170 - (day.total / ceiling) * 150] as const);
  const line = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((share) => (max > 0 ? peso(Math.round(max * share)) : "₱0"));

  return (
    <div className="chart" role="img" aria-label={`Sales over the last 7 days: ${days.map((day) => `${day.label} ${peso(day.total)}`).join(", ")}`}>
      <div className="chart-y-labels">{ticks.map((tick, index) => <span key={index}>{tick}</span>)}</div>
      <div className="chart-area">
        <div className="chart-grid-lines"><i /><i /><i /><i /><i /></div>
        <svg className="chart-line" viewBox="0 0 700 180" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#77a77f" stopOpacity=".23" />
              <stop offset="100%" stopColor="#77a77f" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${line} L700 180 L0 180 Z`} fill="url(#salesFill)" />
          <path d={line} fill="none" stroke="#528961" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="chart-x-labels">{days.map((day, index) => <span key={index}>{day.label}</span>)}</div>
      </div>
    </div>
  );
}

export function Dashboard({
  inventory,
  stats,
  user,
  onScan,
  onNavigate,
  itemActions,
}: {
  inventory: InventoryItem[];
  stats: InventoryStats | null;
  user: AppUser;
  onScan: () => void;
  onNavigate: (key: NavKey) => void;
  itemActions: ItemActions;
}) {
  const days = salesByDay(inventory);
  const weekTotal = days.reduce((sum, day) => sum + day.total, 0);
  const daysToSell = averageDaysToSell(inventory);
  const category = topCategory(inventory);

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR RESELLER OVERVIEW</div>
          <h1>{greeting()}, {user.firstName} <span>✳</span></h1>
          <p className="welcome-copy">Here&apos;s what&apos;s happening with your finds.</p>
        </div>
        <button className="secondary-button" onClick={() => onNavigate("inventory")}>
          <SlidersHorizontal size={15} /> Manage inventory
        </button>
      </section>

      <section className="metrics-grid" aria-label="Business overview">
        <MetricCard label="Inventory value" value={stats ? peso(stats.inventoryValue) : "—"} note="Asking prices of unsold items" icon={Wallet} tone="tone-green" />
        <MetricCard label="Items in stock" value={stats ? String(stats.itemsInStock) : "—"} note="Drafts and listed items" icon={Shirt} tone="tone-blue" />
        <MetricCard
          label="Average margin"
          value={stats?.averageMargin == null ? "—" : `${(stats.averageMargin * 100).toFixed(1)}%`}
          note="Across all items"
          icon={TrendingUp}
          tone="tone-peach"
        />
        <MetricCard
          label="Sales this month"
          value={stats ? peso(stats.salesThisMonth) : "—"}
          note={stats ? `${stats.itemsSoldThisMonth} ${stats.itemsSoldThisMonth === 1 ? "item" : "items"} sold` : "Loading…"}
          icon={Tag}
          tone="tone-lilac"
        />
      </section>

      <section className="main-grid">
        <article className="panel sales-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">YOUR MOMENTUM</span>
              <h2>Sales overview</h2>
            </div>
            <span className="range-label">Last 7 days</span>
          </div>
          <div className="sales-total-row">
            <strong>{peso(weekTotal)}</strong>
            <span className="compare-note">{weekTotal > 0 ? "from items marked sold" : "No sales yet this week. Mark an item sold to see it here."}</span>
          </div>
          <SalesChart days={days} />
        </article>

        <article className="panel sourcing-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">A LITTLE HEAD START</span>
              <h2>Worth a second look</h2>
            </div>
            <div className="sparkle-badge"><Sparkles size={16} /></div>
          </div>
          <div className="insight-feature">
            <ProductImage src={insightImage} className="insight-image" />
            <div className="insight-copy">
              <span className="insight-category">OUTDOOR · HIGH DEMAND</span>
              <h3>Technical outerwear is moving</h3>
              <p>Outdoor pieces are getting more saves in your market this week.</p>
              <div className="insight-footer"><span><TrendingUp size={14} /> Trending up</span><button onClick={() => onNavigate("insights")}>Explore <ArrowRight size={14} /></button></div>
            </div>
          </div>
          <div className="insight-disclaimer">Demo insight — connect marketplace data to personalize demand.</div>
        </article>
      </section>

      <section className="inventory-section">
        <div className="section-header">
          <div>
            <span className="section-kicker">FRESH FROM YOUR RACK</span>
            <h2>Recently added <span className="section-count">{inventory.length}</span></h2>
          </div>
          <button className="text-button" onClick={() => onNavigate("inventory")}>View all inventory <ArrowRight size={15} /></button>
        </div>
        {inventory.length > 0 ? (
          <div className="product-grid">
            {inventory.slice(0, 4).map((item) => <InventoryCard key={item.id} item={item} actions={itemActions} />)}
          </div>
        ) : (
          <div className="empty-state">
            <Camera size={23} />
            <strong>Your rack is empty.</strong>
            <span>Scan your first find to start tracking it.</span>
            <button className="primary-button" onClick={onScan}><Camera size={16} /> Scan an item</button>
          </div>
        )}
      </section>

      <section className="bottom-grid">
        <article className="panel sourcing-cta">
          <div className="cta-icon"><Camera size={18} /></div>
          <div className="cta-content">
            <span className="section-kicker">FOUND SOMETHING GOOD?</span>
            <h2>Know before you buy.</h2>
            <p>Scan a piece, save the details, and make your next sourcing trip count.</p>
          </div>
          <button className="primary-button" onClick={onScan}>Scan an item <ArrowRight size={16} /></button>
        </article>
        <article className="panel quick-stats">
          <div className="panel-heading">
            <div><span className="section-kicker">THE LITTLE WINS</span><h2>At a glance</h2></div>
            <button className="icon-button subtle-icon-button" aria-label="Open insights" title="Open insights" onClick={() => onNavigate("insights")}><MoreHorizontal size={19} /></button>
          </div>
          <div className="quick-stat-row">
            <span><Clock3 size={15} /> Average time to sell</span>
            <strong>{daysToSell === null ? "—" : `${daysToSell} ${daysToSell === 1 ? "day" : "days"}`}</strong>
          </div>
          <div className="quick-stat-row">
            <span><Heart size={15} /> Most-stocked category</span>
            <strong>{category ? <>{category.name} <small>{category.count} {category.count === 1 ? "item" : "items"}</small></> : "—"}</strong>
          </div>
          <div className="quick-stat-row">
            <span><Tag size={15} /> Sold this month</span>
            <strong>{stats ? stats.itemsSoldThisMonth : "—"}</strong>
          </div>
        </article>
      </section>
      <PageFooter>Made for people who find the good stuff.</PageFooter>
    </>
  );
}
