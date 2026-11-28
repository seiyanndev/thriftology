import { MoreHorizontal } from "lucide-react";
import { peso } from "@/lib/format";
import type { InventoryItem } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { StatusPill } from "./StatusPill";

export function InventoryCard({ item }: { item: InventoryItem }) {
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
