import { useSyncExternalStore } from "react";
import { initialInventory } from "./sample-data";
import type { InventoryItem } from "./types";

// Browser-only persistence for the preview. Replace with API calls once the backend exists.

const STORAGE_KEY = "thriftology:inventory:v1";
const STATUSES = new Set(["Listed", "Draft", "Sold"]);

let state: InventoryItem[] | null = null;
const listeners = new Set<() => void>();

function isInventoryItem(value: unknown): value is InventoryItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "number" &&
    ["name", "brand", "category", "color", "size", "image"].every((key) => typeof item[key] === "string") &&
    ["boughtPrice", "askingPrice", "daysAgo"].every((key) => typeof item[key] === "number") &&
    STATUSES.has(item.status as string)
  );
}

function load(): InventoryItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialInventory;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(isInventoryItem)) return parsed;
  } catch {
    // Storage blocked (private mode, disabled cookies) or corrupt data: fall back to the sample.
  }
  return initialInventory;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  // Another tab changed or cleared the inventory.
  if (event.key === STORAGE_KEY || event.key === null) {
    state = load();
    notify();
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  if (state === null) state = load();
  return state;
}

const getServerSnapshot = () => initialInventory;

export function useInventory() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Updates the inventory and tries to persist it. Returns false if the browser refused to store it. */
export function updateInventory(updater: (current: InventoryItem[]) => InventoryItem[]): boolean {
  state = updater(getSnapshot());
  let saved = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    saved = false; // Quota exceeded or storage blocked; the change still applies for this visit.
  }
  notify();
  return saved;
}

export function resetInventory() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing stored or storage blocked; resetting in memory is enough.
  }
  state = initialInventory;
  notify();
}
