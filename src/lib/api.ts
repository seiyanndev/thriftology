import { apiUrl, getSupabase, signOut } from "./supabase";
import type { InventoryItem, InventoryStats, InventoryStatus, ItemDraft } from "./types";

/** An error from the Thriftology API, with Laravel's per-field validation messages when there are any. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

type ApiPhoto = { id: string; position: number; url: string | null };

type ApiItem = {
  id: string;
  brand: string;
  name: string;
  category: string;
  color: string | null;
  size: string | null;
  status: "draft" | "listed" | "sold";
  bought_price_cents: number;
  asking_price_cents: number;
  sold_price_cents: number | null;
  sold_at: string | null;
  created_at: string;
  photos?: ApiPhoto[];
};

type Page<T> = { data: T[]; meta: { current_page: number; last_page: number } };

const toPesos = (cents: number) => cents / 100;
const toCents = (pesos: number) => Math.round(pesos * 100);

const statusFromApi: Record<ApiItem["status"], InventoryStatus> = { draft: "Draft", listed: "Listed", sold: "Sold" };

function itemFromApi(item: ApiItem): InventoryItem {
  return {
    id: item.id,
    brand: item.brand,
    name: item.name,
    category: item.category,
    color: item.color,
    size: item.size,
    status: statusFromApi[item.status],
    boughtPrice: toPesos(item.bought_price_cents),
    askingPrice: toPesos(item.asking_price_cents),
    soldPrice: item.sold_price_cents === null ? null : toPesos(item.sold_price_cents),
    soldAt: item.sold_at,
    createdAt: item.created_at,
    photos: (item.photos ?? []).map((photo) => ({ id: photo.id, url: photo.url })),
  };
}

function detailsToApi(draft: ItemDraft) {
  return {
    brand: draft.brand,
    name: draft.name,
    category: draft.category,
    color: draft.color,
    size: draft.size,
    bought_price_cents: toCents(draft.boughtPrice),
    asking_price_cents: toCents(draft.askingPrice),
  };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError("You're signed out. Sign in again.", 401);

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/v1${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError("Can't reach the Thriftology API. Check your connection and try again.", 0);
  }

  if (response.status === 401) {
    // The session is no longer valid; sending the user back to sign-in beats a broken screen.
    await signOut();
    throw new ApiError("Your session ended. Sign in again.", 401);
  }
  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const fieldErrors: Record<string, string[]> = body.errors ?? {};
    const firstFieldError = Object.values(fieldErrors)[0]?.[0];
    throw new ApiError(firstFieldError ?? body.message ?? `Request failed (${response.status}).`, response.status, fieldErrors);
  }
  return body as T;
}

/** Every item, newest first, following the API's pages. */
export async function fetchItems(): Promise<InventoryItem[]> {
  const items: InventoryItem[] = [];
  for (let page = 1; ; page++) {
    const result = await request<Page<ApiItem>>(`/items?per_page=100&page=${page}`);
    items.push(...result.data.map(itemFromApi));
    if (result.meta.current_page >= result.meta.last_page) return items;
  }
}

export async function fetchStats(): Promise<InventoryStats> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { data } = await request<{
    data: {
      currency: string;
      inventory_value_cents: number;
      items_in_stock: number;
      average_margin: number | null;
      sales_this_month_cents: number;
      items_sold_this_month: number;
    };
  }>(`/stats/summary?timezone=${encodeURIComponent(timezone)}`);

  return {
    currency: data.currency,
    inventoryValue: toPesos(data.inventory_value_cents),
    itemsInStock: data.items_in_stock,
    averageMargin: data.average_margin,
    salesThisMonth: toPesos(data.sales_this_month_cents),
    itemsSoldThisMonth: data.items_sold_this_month,
  };
}

/**
 * Creates the item, then uploads each photo. Returns how many photos failed, so the item is
 * never lost because of a photo.
 */
export async function createItem(draft: ItemDraft): Promise<{ failedPhotos: number }> {
  const { data: item } = await request<{ data: ApiItem }>("/items", { method: "POST", body: JSON.stringify(detailsToApi(draft)) });

  let failedPhotos = 0;
  for (const photo of draft.photos) {
    try {
      await uploadPhoto(item.id, photo);
    } catch {
      failedPhotos++;
    }
  }
  return { failedPhotos };
}

export async function updateItem(id: string, draft: ItemDraft): Promise<void> {
  await request(`/items/${id}`, { method: "PATCH", body: JSON.stringify(detailsToApi(draft)) });
}

export async function setItemStatus(id: string, status: InventoryStatus): Promise<void> {
  await request(`/items/${id}`, { method: "PATCH", body: JSON.stringify({ status: status.toLowerCase() }) });
}

export async function deleteItem(id: string): Promise<void> {
  await request(`/items/${id}`, { method: "DELETE" });
}

/** Two-step upload: get a one-time link, PUT the file to Supabase Storage, then record it. */
async function uploadPhoto(itemId: string, dataUrl: string): Promise<void> {
  const blob = await (await fetch(dataUrl)).blob();
  const { width, height } = await imageSize(dataUrl);

  const { data: upload } = await request<{ data: { path: string; upload_url: string } }>(`/items/${itemId}/photos/upload-url`, {
    method: "POST",
    body: JSON.stringify({ content_type: blob.type }),
  });

  const stored = await fetch(upload.upload_url, { method: "PUT", body: blob, headers: { "Content-Type": blob.type } });
  if (!stored.ok) throw new ApiError("The photo didn't upload.", stored.status);

  await request(`/items/${itemId}/photos`, { method: "POST", body: JSON.stringify({ path: upload.path, width, height }) });
}

function imageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("Could not read the photo."));
    image.src = src;
  });
}
