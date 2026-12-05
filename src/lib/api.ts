import { apiUrl, getSupabase, signOut } from "./supabase";
import type { DraftPhoto, InventoryItem, InventoryStats, InventoryStatus, ItemDraft } from "./types";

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
 * Uploads the draft's new photos and returns every photo id in the draft's order, plus how many
 * uploads failed. A failed photo is skipped, so the item is never lost because of a photo.
 */
async function savePhotos(itemId: string, photos: DraftPhoto[]): Promise<{ order: string[]; failedPhotos: number }> {
  const order: string[] = [];
  let failedPhotos = 0;
  for (const photo of photos) {
    if ("id" in photo) {
      order.push(photo.id);
      continue;
    }
    try {
      order.push(await uploadPhoto(itemId, photo.dataUrl));
    } catch {
      failedPhotos++;
    }
  }
  return { order, failedPhotos };
}

async function reorderPhotos(itemId: string, order: string[]): Promise<void> {
  await request(`/items/${itemId}/photos`, { method: "PATCH", body: JSON.stringify({ order }) });
}

/** Creates the item, then uploads its photos in order. */
export async function createItem(draft: ItemDraft): Promise<{ failedPhotos: number }> {
  const { data: item } = await request<{ data: ApiItem }>("/items", { method: "POST", body: JSON.stringify(detailsToApi(draft)) });
  const { failedPhotos } = await savePhotos(item.id, draft.photos);
  return { failedPhotos };
}

/**
 * Saves the details, then brings the photos in line with the draft: deletes the ones removed
 * (first, to free slots under the 4-photo limit), uploads new ones, and saves the order.
 */
export async function updateItem(item: InventoryItem, draft: ItemDraft): Promise<{ failedPhotos: number }> {
  await request(`/items/${item.id}`, { method: "PATCH", body: JSON.stringify(detailsToApi(draft)) });

  const kept = new Set(draft.photos.flatMap((photo) => ("id" in photo ? [photo.id] : [])));
  for (const photo of item.photos.filter((existing) => !kept.has(existing.id))) {
    await request(`/items/${item.id}/photos/${photo.id}`, { method: "DELETE" });
  }

  const { order, failedPhotos } = await savePhotos(item.id, draft.photos);
  const unchanged = order.length === item.photos.length && order.every((photoId, index) => item.photos[index]?.id === photoId);
  if (order.length > 1 && !unchanged) await reorderPhotos(item.id, order);

  return { failedPhotos };
}

export async function setItemStatus(id: string, status: InventoryStatus): Promise<void> {
  await request(`/items/${id}`, { method: "PATCH", body: JSON.stringify({ status: status.toLowerCase() }) });
}

export async function deleteItem(id: string): Promise<void> {
  await request(`/items/${id}`, { method: "DELETE" });
}

/** Two-step upload: get a one-time link, PUT the file to Supabase Storage, then record it. Returns the photo's id. */
async function uploadPhoto(itemId: string, dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  const { width, height } = await imageSize(dataUrl);

  const { data: upload } = await request<{ data: { path: string; upload_url: string } }>(`/items/${itemId}/photos/upload-url`, {
    method: "POST",
    body: JSON.stringify({ content_type: blob.type }),
  });

  const stored = await fetch(upload.upload_url, { method: "PUT", body: blob, headers: { "Content-Type": blob.type } });
  if (!stored.ok) throw new ApiError("The photo didn't upload.", stored.status);

  const { data: photo } = await request<{ data: { id: string } }>(`/items/${itemId}/photos`, {
    method: "POST",
    body: JSON.stringify({ path: upload.path, width, height }),
  });
  return photo.id;
}

function imageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("Could not read the photo."));
    image.src = src;
  });
}

export type LogoCheck = {
  /** ok: checked (maybe nothing found) · limited: free-tier limit reached · unavailable: not set up · error: Google failed */
  status: "ok" | "limited" | "unavailable" | "error";
  logos: { name: string; score: number }[];
};

/**
 * Checks up to 2 photos for brand logos with Google Cloud Vision (through the app's server, which
 * enforces the free-tier limits). Never throws: any problem comes back as a status, so the scan
 * dialog can carry on with tag reading alone.
 */
export async function detectLogos(dataUrls: string[]): Promise<LogoCheck> {
  try {
    const images = dataUrls.slice(0, 2).map((dataUrl) => dataUrl.slice(dataUrl.indexOf(",") + 1));
    const { data } = await request<{ data: LogoCheck }>("/vision/logos", { method: "POST", body: JSON.stringify({ images }) });
    return data;
  } catch {
    return { status: "error", logos: [] };
  }
}
