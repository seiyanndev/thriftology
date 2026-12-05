"use client";

import { Archive, Check, MoreHorizontal, Pencil, Tag, Trash2, type LucideIcon } from "lucide-react";
import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useRef } from "react";
import { peso } from "@/lib/format";
import { usePopover } from "@/lib/use-popover";
import type { InventoryItem, InventoryStatus, ItemActions } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { StatusPill } from "./StatusPill";

const statusOptions: { status: InventoryStatus; label: string; icon: LucideIcon }[] = [
  { status: "Listed", label: "Mark as listed", icon: Tag },
  { status: "Sold", label: "Mark as sold", icon: Check },
  { status: "Draft", label: "Move to drafts", icon: Archive },
];

function ItemMenu({ item, actions }: { item: InventoryItem; actions: ItemActions }) {
  const { open, setOpen, rootRef, triggerRef } = usePopover();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
  }, [open]);

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  // Arrow keys move between menu items, as expected for role="menu".
  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? []);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "ArrowDown" ? index + 1 : index - 1;
    items[(next + items.length) % items.length]?.focus();
  };

  return (
    <div ref={rootRef}>
      <button
        ref={triggerRef}
        className="product-more"
        aria-label={`More options for ${item.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal size={17} />
      </button>
      {open && (
        <div ref={menuRef} className="item-menu" role="menu" aria-label={`Actions for ${item.name}`} onKeyDown={onMenuKeyDown}>
          <button role="menuitem" onClick={() => run(() => actions.onEdit(item))}>
            <Pencil size={13} /> Edit details
          </button>
          {statusOptions
            .filter((option) => option.status !== item.status)
            .map(({ status, label, icon: Icon }) => (
              <button key={status} role="menuitem" onClick={() => run(() => actions.onSetStatus(item, status))}>
                <Icon size={13} /> {label}
              </button>
            ))}
          <div className="item-menu-divider" role="separator" />
          <button role="menuitem" className="item-menu-danger" onClick={() => run(() => actions.onDelete(item))}>
            <Trash2 size={13} /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

export function InventoryCard({ item, actions }: { item: InventoryItem; actions: ItemActions }) {
  const price = item.soldPrice ?? item.askingPrice;
  const profit = price - item.boughtPrice;
  const details = [item.category, item.size, item.color].filter(Boolean);
  return (
    <article className="product-card">
      <div className="product-photo-wrap">
        <ProductImage src={item.photos[0]?.url} className="product-photo" />
        <StatusPill status={item.status} />
      </div>
      <ItemMenu item={item} actions={actions} />
      <div className="product-info">
        <div className="product-brand">{item.brand}</div>
        <h3>{item.name}</h3>
        <div className="product-meta">
          {details.map((detail, index) => (
            <span key={index} className="product-meta-part">{index > 0 && <span>·</span>}{detail}</span>
          ))}
        </div>
        <div className="product-prices">
          <div><small>{item.status === "Sold" ? "SOLD FOR" : "ASKING"}</small><strong>{peso(price)}</strong></div>
          <div className="product-profit"><small>{item.status === "Sold" ? "PROFIT" : "EST. PROFIT"}</small><strong>{profit >= 0 ? "+" : ""}{peso(profit)}</strong></div>
        </div>
      </div>
    </article>
  );
}
