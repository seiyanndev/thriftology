export type InventoryStatus = "Listed" | "Draft" | "Sold";

export type InventoryItem = {
  id: number;
  name: string;
  brand: string;
  category: string;
  color: string;
  size: string;
  boughtPrice: number;
  askingPrice: number;
  status: InventoryStatus;
  daysAgo: number;
  image: string;
};

/** Fields the user supplies when adding a find; id, age, and status are assigned on save. */
export type NewInventoryItem = Omit<InventoryItem, "id" | "daysAgo" | "status">;

/** Per-item actions offered from an inventory card's "more" menu. */
export type ItemActions = {
  onEdit: (item: InventoryItem) => void;
  onSetStatus: (item: InventoryItem, status: InventoryStatus) => void;
  onDelete: (item: InventoryItem) => void;
};

export type NavKey = "dashboard" | "inventory" | "insights" | "wishlist" | "help";
