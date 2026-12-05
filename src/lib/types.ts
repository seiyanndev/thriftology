export type InventoryStatus = "Listed" | "Draft" | "Sold";

export type ItemPhoto = {
  id: string;
  /** Expiring viewing link; null if storage couldn't be reached. */
  url: string | null;
};

/** An item as the app uses it. Prices are pesos; the API stores centavos. */
export type InventoryItem = {
  id: string;
  name: string;
  brand: string;
  category: string;
  color: string | null;
  size: string | null;
  boughtPrice: number;
  askingPrice: number;
  soldPrice: number | null;
  status: InventoryStatus;
  soldAt: string | null;
  createdAt: string;
  photos: ItemPhoto[];
};

/** A photo in the dialog: one already saved (by id) or a new one (a compressed JPEG data URL). */
export type DraftPhoto = { id: string } | { dataUrl: string };

/** What the scan and edit dialog produces. Photos are in display order; the first is the cover. */
export type ItemDraft = {
  brand: string;
  name: string;
  category: string;
  color: string | null;
  size: string | null;
  boughtPrice: number;
  askingPrice: number;
  photos: DraftPhoto[];
};

/** Dashboard numbers from the API, in pesos. */
export type InventoryStats = {
  currency: string;
  inventoryValue: number;
  itemsInStock: number;
  /** Fraction (0.77 = 77%); null when no item has a price. */
  averageMargin: number | null;
  salesThisMonth: number;
  itemsSoldThisMonth: number;
};

/** The signed-in person, as shown in the app. */
export type AppUser = {
  name: string;
  firstName: string;
  email: string;
};

/** Per-item actions offered from an inventory card's "more" menu. */
export type ItemActions = {
  onEdit: (item: InventoryItem) => void;
  onSetStatus: (item: InventoryItem, status: InventoryStatus) => void;
  onDelete: (item: InventoryItem) => void;
};

export type NavKey = "dashboard" | "inventory" | "insights" | "wishlist" | "help";
