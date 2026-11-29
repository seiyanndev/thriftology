import { useCallback, useEffect, useState } from "react";
import { fetchItems, fetchStats } from "./api";
import type { InventoryItem, InventoryStats } from "./types";

export type InventoryState = {
  items: InventoryItem[];
  stats: InventoryStats | null;
  status: "loading" | "ready" | "error";
  error: string | null;
  /** Reloads items and stats from the API; call after every change. */
  refresh: () => Promise<void>;
};

const loadInventory = () => Promise.all([fetchItems(), fetchStats()]);

const messageOf = (caught: unknown) => (caught instanceof Error ? caught.message : "Couldn't load your inventory.");

/** The signed-in user's inventory and dashboard numbers, loaded from the API. */
export function useInventory(): InventoryState {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [status, setStatus] = useState<InventoryState["status"]>("loading");
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback(([nextItems, nextStats]: [InventoryItem[], InventoryStats]) => {
    setItems(nextItems);
    setStats(nextStats);
    setError(null);
    setStatus("ready");
  }, []);

  const fail = useCallback((caught: unknown) => {
    setError(messageOf(caught));
    // Keep showing what was already loaded; only a failed first load becomes an error screen.
    setStatus((current) => (current === "ready" ? "ready" : "error"));
  }, []);

  const refresh = useCallback(() => loadInventory().then(apply, fail), [apply, fail]);

  useEffect(() => {
    let cancelled = false;
    loadInventory().then(
      (result) => !cancelled && apply(result),
      (caught) => !cancelled && fail(caught),
    );
    return () => {
      cancelled = true;
    };
  }, [apply, fail]);

  return { items, stats, status, error, refresh };
}
