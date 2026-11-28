"use client";

import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { inventoryCategories } from "@/lib/sample-data";
import type { InventoryItem, ItemActions } from "@/lib/types";
import { InventoryCard } from "./InventoryCard";
import { PageFooter } from "./PageFooter";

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
  itemActions: ItemActions;
  /** Shown only when the inventory differs from the sample data. */
  onReset?: () => void;
}) {
  const [category, setCategory] = useState("All items");
  const query = search.toLowerCase();
  const filtered = inventory.filter((item) => {
    const matchesSearch = `${item.brand} ${item.name} ${item.category} ${item.color} ${item.size}`
      .toLowerCase()
      .includes(query);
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
          {inventoryCategories.map((name) => (
            <button key={name} role="tab" aria-selected={category === name} className={category === name ? "filter-tab active-filter-tab" : "filter-tab"} onClick={() => setCategory(name)}>
              {name}{name === "All items" && <span>{inventory.length}</span>}
            </button>
          ))}
        </div>
        <button className="secondary-button filter-button"><SlidersHorizontal size={15} /> Filters</button>
      </section>
      {filtered.length > 0 ? (
        <div className="product-grid inventory-grid">
          {filtered.map((item) => <InventoryCard key={item.id} item={item} actions={itemActions} />)}
        </div>
      ) : (
        <div className="empty-state"><Search size={23} /><strong>No finds match that search.</strong><span>Try another brand, color, or style.</span></div>
      )}
      <PageFooter>
        {filtered.length} of {inventory.length} items
        {onReset && <button className="text-button footer-reset" onClick={onReset}>Reset to sample data</button>}
      </PageFooter>
    </>
  );
}
