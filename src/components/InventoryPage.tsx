"use client";

import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { inventoryCategories } from "@/lib/sample-data";
import type { InventoryItem, InventoryStatus, ItemActions } from "@/lib/types";
import { usePopover } from "@/lib/use-popover";
import { InventoryCard } from "./InventoryCard";
import { PageFooter } from "./PageFooter";

type StatusFilter = "All" | InventoryStatus;
type SortKey = "newest" | "profit" | "price-high" | "price-low";

const statusFilters: StatusFilter[] = ["All", "Listed", "Draft", "Sold"];
const sortOptions: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest first" },
  { key: "profit", label: "Highest profit" },
  { key: "price-high", label: "Price: high to low" },
  { key: "price-low", label: "Price: low to high" },
];

const sorters: Record<SortKey, ((a: InventoryItem, b: InventoryItem) => number) | null> = {
  newest: null, // Inventory is already stored newest first.
  profit: (a, b) => b.askingPrice - b.boughtPrice - (a.askingPrice - a.boughtPrice),
  "price-high": (a, b) => b.askingPrice - a.askingPrice,
  "price-low": (a, b) => a.askingPrice - b.askingPrice,
};

function FiltersPopover({
  status,
  setStatus,
  sort,
  setSort,
}: {
  status: StatusFilter;
  setStatus: (value: StatusFilter) => void;
  sort: SortKey;
  setSort: (value: SortKey) => void;
}) {
  const { open, setOpen, rootRef, triggerRef } = usePopover();
  const activeCount = (status !== "All" ? 1 : 0) + (sort !== "newest" ? 1 : 0);

  return (
    <div className="popover-anchor" ref={rootRef}>
      <button
        ref={triggerRef}
        className={`secondary-button filter-button ${activeCount ? "filter-button-active" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <SlidersHorizontal size={15} /> Filters{activeCount > 0 && <span className="filter-badge">{activeCount}</span>}
      </button>
      {open && (
        <div className="popover-panel filters-panel" role="dialog" aria-label="Filter and sort inventory">
          <fieldset>
            <legend>Status</legend>
            {statusFilters.map((value) => (
              <label key={value} className="popover-option">
                <input type="radio" name="status-filter" checked={status === value} onChange={() => setStatus(value)} />
                {value === "All" ? "All statuses" : value}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Sort by</legend>
            {sortOptions.map(({ key, label }) => (
              <label key={key} className="popover-option">
                <input type="radio" name="sort" checked={sort === key} onChange={() => setSort(key)} />
                {label}
              </label>
            ))}
          </fieldset>
          <button
            className="text-button popover-clear"
            disabled={activeCount === 0}
            onClick={() => {
              setStatus("All");
              setSort("newest");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

export function InventoryPage({
  inventory,
  search,
  onScan,
  onReset,
  itemActions,
}: {
  inventory: InventoryItem[];
  search: string;
  onScan: () => void;
  /** Shown only when the inventory differs from the sample data. */
  onReset?: () => void;
  itemActions: ItemActions;
}) {
  const [category, setCategory] = useState("All items");
  const [status, setStatus] = useState<StatusFilter>("All");
  const [sort, setSort] = useState<SortKey>("newest");
  const query = search.toLowerCase();
  const filtered = inventory.filter((item) => {
    const matchesSearch = `${item.brand} ${item.name} ${item.category} ${item.color} ${item.size}`
      .toLowerCase()
      .includes(query);
    const matchesCategory = category === "All items" || item.category === category;
    const matchesStatus = status === "All" || item.status === status;
    return matchesSearch && matchesCategory && matchesStatus;
  });
  const sorter = sorters[sort];
  const visible = sorter ? [...filtered].sort(sorter) : filtered;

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
          {inventoryCategories.map((name) => (
            <button key={name} role="tab" aria-selected={category === name} className={category === name ? "filter-tab active-filter-tab" : "filter-tab"} onClick={() => setCategory(name)}>
              {name}{name === "All items" && <span>{inventory.length}</span>}
            </button>
          ))}
        </div>
        <FiltersPopover status={status} setStatus={setStatus} sort={sort} setSort={setSort} />
      </section>
      {visible.length > 0 ? (
        <div className="product-grid inventory-grid">
          {visible.map((item) => <InventoryCard key={item.id} item={item} actions={itemActions} />)}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={23} />
          <strong>{inventory.length === 0 ? "Your inventory is empty." : "No finds match these filters."}</strong>
          <span>{inventory.length === 0 ? "Scan an item to add your first find." : "Try another search, category, or status."}</span>
        </div>
      )}
      <PageFooter>
        {visible.length} of {inventory.length} items
        {onReset && <button className="text-button footer-reset" onClick={onReset}>Reset to sample data</button>}
      </PageFooter>
    </>
  );
}
