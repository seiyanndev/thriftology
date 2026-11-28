import type { InventoryStatus } from "@/lib/types";

export function StatusPill({ status }: { status: InventoryStatus }) {
  return <span className={`status-pill status-${status.toLowerCase()}`}>{status}</span>;
}
