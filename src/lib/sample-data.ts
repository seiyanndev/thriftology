import type { InventoryItem } from "./types";

// Illustrative preview data. Replace with API data once the backend is connected.

export const initialInventory: InventoryItem[] = [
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

/** Fallback photo used when an item is saved without one. */
export const placeholderImage = initialInventory[0].image;

export const chartDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const inventoryCategories = ["All items", "Outerwear", "Sweatshirts", "Fleece"];

export const itemCategories = ["Outerwear", "Sweatshirts", "Fleece", "Shirts", "Accessories"];
