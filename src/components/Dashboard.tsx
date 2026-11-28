"use client";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Clock3,
  Heart,
  MapPin,
  MoreHorizontal,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Tag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { peso } from "@/lib/format";
import { chartDays, placeholderImage } from "@/lib/sample-data";
import type { InventoryItem, ItemActions, NavKey } from "@/lib/types";
import { InventoryCard } from "./InventoryCard";
import { MetricCard } from "./MetricCard";
import { PageFooter } from "./PageFooter";
import { ProductImage } from "./ProductImage";

const salesPath =
  "M0 128 C45 119 58 110 100 117 S160 98 200 102 S260 67 300 81 S355 96 400 72 S465 51 500 64 S550 31 600 42 S650 28 700 15";

export function Dashboard({
  inventory,
  onScan,
  onNavigate,
  itemActions,
}: {
  inventory: InventoryItem[];
  onScan: () => void;
  onNavigate: (key: NavKey) => void;
  itemActions: ItemActions;
}) {
  // Sold items are no longer stock, so they don't count toward value or item count.
  const inStock = inventory.filter((item) => item.status !== "Sold");
  const inventoryValue = inStock.reduce((total, item) => total + item.askingPrice, 0);
  const averageMargin = inventory.length
    ? inventory.reduce(
        (total, item) =>
          total + (item.askingPrice > 0 ? (item.askingPrice - item.boughtPrice) / item.askingPrice : 0),
        0,
      ) / inventory.length
    : 0;

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR RESELLER OVERVIEW</div>
          <h1>Good morning, Alex <span>✳</span></h1>
          <p className="welcome-copy">Here&apos;s what&apos;s happening with your finds.</p>
        </div>
        <button className="secondary-button" onClick={() => onNavigate("inventory")}>
          <SlidersHorizontal size={15} /> Manage inventory
        </button>
      </section>

      <section className="metrics-grid" aria-label="Business overview">
        <MetricCard label="Inventory value" value={peso(inventoryValue)} change="+12.8%" changeLabel="vs last month" icon={Wallet} tone="tone-green" />
        <MetricCard label="Items in stock" value={String(inStock.length)} change="+4" changeLabel="this month" icon={Shirt} tone="tone-blue" />
        <MetricCard label="Average margin" value={`${(averageMargin * 100).toFixed(1)}%`} change="+5.2%" changeLabel="vs last month" icon={TrendingUp} tone="tone-peach" />
        <MetricCard label="Sales this month" value="₱32,480" change="+18.4%" changeLabel="vs last month" icon={Tag} tone="tone-lilac" />
      </section>

      <section className="main-grid">
        <article className="panel sales-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">YOUR MOMENTUM</span>
              <h2>Sales overview</h2>
            </div>
            <span className="range-label">This week</span>
          </div>
          <div className="sales-total-row">
            <strong>₱12,840</strong>
            <span className="positive-note"><ArrowUpRight size={14} /> 16.8%</span>
            <span className="compare-note">vs last week</span>
          </div>
          <div className="chart" role="img" aria-label="Sales chart showing an upward trend through the week">
            <div className="chart-y-labels"><span>₱8k</span><span>₱6k</span><span>₱4k</span><span>₱2k</span><span>₱0</span></div>
            <div className="chart-area">
              <div className="chart-grid-lines"><i /><i /><i /><i /><i /></div>
              <svg className="chart-line" viewBox="0 0 700 180" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#77a77f" stopOpacity=".23" />
                    <stop offset="100%" stopColor="#77a77f" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={`${salesPath} L700 180 L0 180 Z`} fill="url(#salesFill)" />
                <path d={salesPath} fill="none" stroke="#528961" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                <circle cx="600" cy="42" r="5" fill="#fff" stroke="#528961" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="chart-x-labels">{chartDays.map((day) => <span key={day}>{day}</span>)}</div>
            </div>
          </div>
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
            <ProductImage src={placeholderImage} className="insight-image" />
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
        <div className="product-grid">
          {inventory.slice(0, 4).map((item) => <InventoryCard key={item.id} item={item} actions={itemActions} />)}
        </div>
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
          <div className="quick-stat-row"><span><Clock3 size={15} /> Average time to sell</span><strong>12 days <small className="stat-good"><ArrowDownRight size={13} /> 3 days</small></strong></div>
          <div className="quick-stat-row"><span><Heart size={15} /> Most-loved category</span><strong>Outerwear <small>8 items</small></strong></div>
          <div className="quick-stat-row"><span><MapPin size={15} /> Sourcing goal</span><strong>18 <small>of 25 finds</small></strong></div>
        </article>
      </section>
      <PageFooter>Made for people who find the good stuff.</PageFooter>
    </>
  );
}
