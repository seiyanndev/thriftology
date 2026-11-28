"use client";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bookmark,
  Boxes,
  Camera,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Heart,
  LayoutDashboard,
  MapPin,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Shirt,
  SlidersHorizontal,
  ScanLine,
  Sparkles,
  Tag,
  TrendingUp,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, type FormEvent, useState } from "react";

type InventoryItem = {
  id: number;
  name: string;
  brand: string;
  category: string;
  color: string;
  size: string;
  boughtPrice: number;
  askingPrice: number;
  status: "Listed" | "Draft" | "Sold";
  daysAgo: number;
  image: string;
};

const initialInventory: InventoryItem[] = [
  {
    id: 1,
    name: "Retro Nuptse 700 Puffer",
    brand: "The North Face",
    category: "Outerwear",
    color: "Forest green",
    size: "L",
    boughtPrice: 950,
    askingPrice: 4850,
    status: "Listed",
    daysAgo: 1,
    image:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 2,
    name: "Classic Trefoil Crewneck",
    brand: "Adidas",
    category: "Sweatshirts",
    color: "Heather grey",
    size: "M",
    boughtPrice: 380,
    askingPrice: 1650,
    status: "Listed",
    daysAgo: 2,
    image:
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 3,
    name: "Synchilla Snap-T Fleece",
    brand: "Patagonia",
    category: "Fleece",
    color: "Blue / red",
    size: "M",
    boughtPrice: 720,
    askingPrice: 3200,
    status: "Draft",
    daysAgo: 3,
    image:
      "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 4,
    name: "Vintage Track Jacket",
    brand: "Nike",
    category: "Outerwear",
    color: "Black",
    size: "L",
    boughtPrice: 500,
    askingPrice: 2450,
    status: "Listed",
    daysAgo: 4,
    image:
      "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=85",
  },
];

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, key: "dashboard" },
  { label: "Inventory", icon: Boxes, key: "inventory" },
  { label: "Insights", icon: BarChart3, key: "insights" },
  { label: "Wishlist", icon: Heart, key: "wishlist" },
];

const chartBars = [
  { day: "Mon", value: 42 },
  { day: "Tue", value: 64 },
  { day: "Wed", value: 51 },
  { day: "Thu", value: 79 },
  { day: "Fri", value: 57 },
  { day: "Sat", value: 92 },
  { day: "Sun", value: 69 },
];

const peso = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(value);

function ProductImage({
  src,
  className = "",
}: {
  src: string;
  className?: string;
}) {
  return (
    <div
      className={`product-image ${className}`}
      role="img"
      aria-label="Clothing item photo"
      style={{ backgroundImage: `url("${src}")` }}
    />
  );
}

function StatusPill({ status }: { status: InventoryItem["status"] }) {
  return <span className={`status-pill status-${status.toLowerCase()}`}>{status}</span>;
}

function Sidebar({
  activeNav,
  onNavigate,
  inventoryCount,
  mobileOpen,
  onClose,
}: {
  activeNav: string;
  onNavigate: (key: string) => void;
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

function Header({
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

function MetricCard({
  label,
  value,
  change,
  changeLabel,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  change: string;
  changeLabel: string;
  icon: typeof Wallet;
  tone: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <div className={`metric-icon ${tone}`}><Icon size={17} strokeWidth={1.9} /></div>
      </div>
      <strong className="metric-value">{value}</strong>
      <div className="metric-foot">
        <span className="metric-change"><ArrowUpRight size={14} />{change}</span>
        <span>{changeLabel}</span>
      </div>
    </article>
  );
}

function Dashboard({
  inventory,
  onScan,
  onNavigate,
}: {
  inventory: InventoryItem[];
  onScan: () => void;
  onNavigate: (key: string) => void;
}) {
  const inventoryValue = inventory.reduce((total, item) => total + item.askingPrice, 0);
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
        <MetricCard label="Items in stock" value={String(inventory.length)} change="+4" changeLabel="this month" icon={Shirt} tone="tone-blue" />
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
            <button className="select-button">This week <ChevronDown size={14} /></button>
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
                <path d="M0 128 C45 119 58 110 100 117 S160 98 200 102 S260 67 300 81 S355 96 400 72 S465 51 500 64 S550 31 600 42 S650 28 700 15 L700 180 L0 180 Z" fill="url(#salesFill)" />
                <path d="M0 128 C45 119 58 110 100 117 S160 98 200 102 S260 67 300 81 S355 96 400 72 S465 51 500 64 S550 31 600 42 S650 28 700 15" fill="none" stroke="#528961" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                <circle cx="600" cy="42" r="5" fill="#fff" stroke="#528961" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="chart-x-labels">{chartBars.map((bar) => <span key={bar.day}>{bar.day}</span>)}</div>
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
            <ProductImage src={initialInventory[0].image} className="insight-image" />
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
          {inventory.slice(0, 4).map((item) => <InventoryCard key={item.id} item={item} />)}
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
            <button className="icon-button subtle-icon-button" aria-label="More stats"><MoreHorizontal size={19} /></button>
          </div>
          <div className="quick-stat-row"><span><Clock3 size={15} /> Average time to sell</span><strong>12 days <small className="stat-good"><ArrowDownRight size={13} /> 3 days</small></strong></div>
          <div className="quick-stat-row"><span><Heart size={15} /> Most-loved category</span><strong>Outerwear <small>8 items</small></strong></div>
          <div className="quick-stat-row"><span><MapPin size={15} /> Sourcing goal</span><strong>18 <small>of 25 finds</small></strong></div>
        </article>
      </section>
      <footer className="page-footer"><span>Made for people who find the good stuff.</span><span>Thriftology <span className="footer-dot">·</span> Preview</span></footer>
    </>
  );
}

function InventoryCard({ item }: { item: InventoryItem }) {
  const profit = item.askingPrice - item.boughtPrice;
  return (
    <article className="product-card">
      <div className="product-photo-wrap">
        <ProductImage src={item.image} className="product-photo" />
        <StatusPill status={item.status} />
        <button className="product-more" aria-label={`More options for ${item.name}`}><MoreHorizontal size={17} /></button>
      </div>
      <div className="product-info">
        <div className="product-brand">{item.brand}</div>
        <h3>{item.name}</h3>
        <div className="product-meta">{item.category}<span>·</span>{item.size}<span>·</span>{item.color}</div>
        <div className="product-prices">
          <div><small>ASKING</small><strong>{peso(item.askingPrice)}</strong></div>
          <div className="product-profit"><small>EST. PROFIT</small><strong>+{peso(profit)}</strong></div>
        </div>
      </div>
    </article>
  );
}

function InventoryPage({
  inventory,
  search,
  onScan,
}: {
  inventory: InventoryItem[];
  search: string;
  onScan: () => void;
}) {
  const [category, setCategory] = useState("All items");
  const categories = ["All items", "Outerwear", "Sweatshirts", "Fleece"];
  const filtered = inventory.filter((item) => {
    const matchesSearch = `${item.brand} ${item.name} ${item.category} ${item.color} ${item.size}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCategory = category === "All items" || item.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <>
      <section className="welcome-row inventory-welcome">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR COLLECTION</div>
          <h1>Inventory <span className="title-count">{inventory.length} items</span></h1>
          <p className="welcome-copy">Everything you&apos;ve found, in one place.</p>
        </div>
        <button className="primary-button" onClick={onScan}><Plus size={16} /> Add an item</button>
      </section>
      <section className="inventory-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter inventory by category">
          {categories.map((name) => (
            <button key={name} role="tab" aria-selected={category === name} className={category === name ? "filter-tab active-filter-tab" : "filter-tab"} onClick={() => setCategory(name)}>
              {name}{name === "All items" && <span>{inventory.length}</span>}
            </button>
          ))}
        </div>
        <button className="secondary-button filter-button"><SlidersHorizontal size={15} /> Filters</button>
      </section>
      {filtered.length > 0 ? (
        <div className="product-grid inventory-grid">
          {filtered.map((item) => <InventoryCard key={item.id} item={item} />)}
        </div>
      ) : (
        <div className="empty-state"><Search size={23} /><strong>No finds match that search.</strong><span>Try another brand, color, or style.</span></div>
      )}
      <footer className="page-footer"><span>{filtered.length} of {inventory.length} items</span><span>Thriftology <span className="footer-dot">·</span> Preview</span></footer>
    </>
  );
}

function ComingSoon({ page, onScan }: { page: string; onScan: () => void }) {
  const content: Record<string, { icon: typeof Heart; title: string; description: string }> = {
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
  const selected = content[page] ?? content.insights;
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

function ScanModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (item: Omit<InventoryItem, "id" | "daysAgo" | "status">) => void;
}) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [step, setStep] = useState<"capture" | "details">("capture");
  const [demoResult, setDemoResult] = useState(false);
  const [form, setForm] = useState({
    brand: "",
    name: "",
    category: "Outerwear",
    color: "",
    size: "",
    boughtPrice: "",
    askingPrice: "",
  });
  const [error, setError] = useState("");

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (files.length > 4) {
      setError("Choose up to 4 photos at a time.");
      return;
    }
    if (files.some((file) => file.size > 8 * 1024 * 1024)) {
      setError("Each photo must be 8 MB or smaller.");
      return;
    }
    setError("");
    Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === "string") resolve(reader.result);
              else reject(new Error("Could not read the selected photo."));
            };
            reader.onerror = () => reject(new Error("Could not read the selected photo."));
            reader.readAsDataURL(file);
          }),
      ),
    )
      .then(setPhotos)
      .catch(() => setError("One of those photos could not be opened. Please try another image."));
  };

  const useDemo = () => {
    setDemoResult(true);
    setForm({
      brand: "The North Face",
      name: "Retro Nuptse 700 Puffer",
      category: "Outerwear",
      color: "Forest green",
      size: "L",
      boughtPrice: "950",
      askingPrice: "4850",
    });
    setStep("details");
  };

  const reviewPhotos = () => {
    setDemoResult(false);
    setError("");
    setStep("details");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const boughtPrice = Number(form.boughtPrice);
    const askingPrice = Number(form.askingPrice);
    if (!form.brand.trim() || !form.name.trim() || !Number.isFinite(boughtPrice) || boughtPrice < 0 || !Number.isFinite(askingPrice) || askingPrice < 0) {
      setError("Add a brand, item name, and valid purchase and asking prices.");
      return;
    }
    onSave({
      brand: form.brand.trim(),
      name: form.name.trim(),
      category: form.category,
      color: form.color.trim() || "Not set",
      size: form.size.trim() || "—",
      boughtPrice,
      askingPrice,
      image: photos[0] ?? initialInventory[0].image,
    });
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="scan-modal" role="dialog" aria-modal="true" aria-labelledby="scan-title">
        <div className="modal-header">
          <div className="modal-title-mark"><ScanLine size={19} /></div>
          <div><span className="section-kicker">A NEW FIND</span><h2 id="scan-title">{step === "capture" ? "Scan an item" : "Add item details"}</h2></div>
          <button className="icon-button modal-close" onClick={onClose} aria-label="Close scan dialog"><X size={19} /></button>
        </div>
        {step === "capture" ? (
          <>
            <p className="modal-intro">Capture a few details now. You can add more photos and identification tools as they become available.</p>
            <label className="upload-zone">
              <input type="file" accept="image/*" capture="environment" multiple onChange={handleFiles} />
              {photos.length > 0 ? (
                <div className="photo-previews">
                  {photos.map((photo, index) => <Image src={photo} alt={`Selected item photo ${index + 1}`} width={70} height={87} unoptimized key={`${index}-${photo.slice(0, 20)}`} />)}
                  <span><Check size={14} /> {photos.length} {photos.length === 1 ? "photo" : "photos"} added · tap to change</span>
                </div>
              ) : (
                <>
                  <div className="upload-icon"><Camera size={21} /></div>
                  <strong>Take a photo or upload images</strong>
                  <span>Front, logo, and tags work best · up to 4 photos</span>
                  <span className="upload-choose"><Upload size={14} /> Choose photos</span>
                </>
              )}
            </label>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions capture-actions">
              <button className="text-button demo-link" onClick={useDemo}><Sparkles size={15} /> Try a sample result</button>
              <button className="primary-button" onClick={reviewPhotos} disabled={photos.length === 0}>Add details <ArrowRight size={15} /></button>
            </div>
            <div className="modal-footnote"><Sparkles size={14} /> AI identification is not connected in this preview. Photo details stay in this browser session.</div>
          </>
        ) : (
          <form onSubmit={submit}>
            <div className="recognition-note">
              {demoResult ? <Sparkles size={16} /> : <Camera size={16} />}
              <span>{demoResult ? "Sample result · edit any field before saving." : "Photos added · AI identification isn’t connected yet. Enter what you know."}</span>
            </div>
            <div className="form-grid">
              <label>Brand<input required value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} placeholder="e.g. Patagonia" /></label>
              <label>Item name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Retro fleece jacket" /></label>
              <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option>Outerwear</option><option>Sweatshirts</option><option>Fleece</option><option>Shirts</option><option>Accessories</option></select></label>
              <label>Color<input value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} placeholder="e.g. Navy blue" /></label>
              <label>Size<input value={form.size} onChange={(event) => setForm({ ...form, size: event.target.value })} placeholder="e.g. M" /></label>
              <label>Purchase price <span>(₱)</span><input required type="number" min="0" step="1" value={form.boughtPrice} onChange={(event) => setForm({ ...form, boughtPrice: event.target.value })} placeholder="0" /></label>
              <label className="full-field">Suggested asking price <span>(₱)</span><input required type="number" min="0" step="1" value={form.askingPrice} onChange={(event) => setForm({ ...form, askingPrice: event.target.value })} placeholder="0" /></label>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setStep("capture")}>Back</button>
              <button type="submit" className="primary-button"><Check size={16} /> Save to inventory</button>
            </div>
            <div className="modal-footnote"><Bookmark size={14} /> Details are saved in this preview only, not to an account.</div>
          </form>
        )}
      </section>
    </div>
  );
}

export default function Home() {
  const [inventory, setInventory] = useState(initialInventory);
  const [activeNav, setActiveNav] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const saveItem = (item: Omit<InventoryItem, "id" | "daysAgo" | "status">) => {
    setInventory((current) => [{ ...item, id: Date.now(), daysAgo: 0, status: "Draft" }, ...current]);
    setScanOpen(false);
    setActiveNav("inventory");
    setToast("Saved to your inventory");
    window.setTimeout(() => setToast(""), 3200);
  };

  return (
    <div className="app-shell">
      <Sidebar activeNav={activeNav} onNavigate={setActiveNav} inventoryCount={inventory.length} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="main-shell">
        <Header onScan={() => setScanOpen(true)} onMenu={() => setMobileOpen(true)} search={search} setSearch={setSearch} />
        <main className="page-content">
          {activeNav === "dashboard" ? <Dashboard inventory={inventory} onScan={() => setScanOpen(true)} onNavigate={setActiveNav} /> :
            activeNav === "inventory" ? <InventoryPage inventory={inventory} search={search} onScan={() => setScanOpen(true)} /> :
              <ComingSoon page={activeNav} onScan={() => setScanOpen(true)} />}
          {activeNav === "dashboard" && inventory.length > initialInventory.length && <span className="sr-only">Your inventory now contains {inventory.length} items.</span>}
        </main>
      </div>
      {scanOpen && <ScanModal onClose={() => setScanOpen(false)} onSave={saveItem} />}
      {toast && <div className="toast-message" role="status"><Check size={17} /> {toast}</div>}
    </div>
  );
}
