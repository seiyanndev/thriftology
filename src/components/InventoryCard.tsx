"use client";

import { Archive, Check, MoreHorizontal, Pencil, Tag, Trash2, type LucideIcon } from "lucide-react";
import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from "react";
import { peso } from "@/lib/format";
import type { InventoryItem, InventoryStatus, ItemActions } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { StatusPill } from "./StatusPill";

const statusOptions: { status: InventoryStatus; label: string; icon: LucideIcon }[] = [
  { status: "Listed", label: "Mark as listed", icon: Tag },
  { status: "Sold", label: "Mark as sold", icon: Check },
  { status: "Draft", label: "Move to drafts", icon: Archive },
];

function ItemMenu({ item, actions }: { item: InventoryItem; actions: ItemActions }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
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
        ref={buttonRef}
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
  const profit = item.askingPrice - item.boughtPrice;
  return (
    <article className="product-card">
      <div className="product-photo-wrap">
        <ProductImage src={item.image} className="product-photo" />
        <StatusPill status={item.status} />
      </div>
      <ItemMenu item={item} actions={actions} />
      <div className="product-info">
        <div className="product-brand">{item.brand}</div>
        <h3>{item.name}</h3>
        <div className="product-meta">{item.category}<span>·</span>{item.size}<span>·</span>{item.color}</div>
        <div className="product-prices">
          <div><small>{item.status === "Sold" ? "SOLD FOR" : "ASKING"}</small><strong>{peso(item.askingPrice)}</strong></div>
          <div className="product-profit"><small>{item.status === "Sold" ? "PROFIT" : "EST. PROFIT"}</small><strong>+{peso(profit)}</strong></div>
        </div>
      </div>
    </article>
  );
}
