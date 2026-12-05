import type { SupabaseClient } from "@supabase/supabase-js";
import type { FieldErrors } from "./http";

export const PHOTO_BUCKET = "item-photos";
export const MAX_PHOTOS = 4;
export const VIEW_LINK_SECONDS = 3600;
export const UPLOAD_LINK_SECONDS = 7200;
export const MAX_PRICE_CENTS = 100_000_000;

export const CONTENT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const STATUSES = ["draft", "listed", "sold"] as const;

/** Columns selected for every item response, photos included. */
export const ITEM_COLUMNS =
  "id, brand, name, category, color, size, status, bought_price_cents, asking_price_cents, sold_price_cents, sold_at, notes, created_at, updated_at, item_photos(id, position, storage_path, width, height)";

type PhotoRow = { id: string; position: number; storage_path: string; width: number | null; height: number | null };

export type ItemRow = {
  id: string;
  brand: string;
  name: string;
  category: string;
  color: string | null;
  size: string | null;
  status: (typeof STATUSES)[number];
  bought_price_cents: number;
  asking_price_cents: number;
  sold_price_cents: number | null;
  sold_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  item_photos?: PhotoRow[];
};

/** Expiring viewing links for all the photos at once; an empty map if Storage can't be reached. */
export async function signPhotoUrls(supabase: SupabaseClient, rows: ItemRow[]): Promise<Map<string, string>> {
  const paths = rows.flatMap((row) => (row.item_photos ?? []).map((photo) => photo.storage_path));
  if (!paths.length) return new Map();
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, VIEW_LINK_SECONDS);
  if (error || !data) {
    console.error("[api] signing photo links", error);
    return new Map();
  }
  const urls = new Map<string, string>();
  for (const entry of data) {
    if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  }
  return urls;
}

export function itemResponse(row: ItemRow, urls: Map<string, string>) {
  const photos = [...(row.item_photos ?? [])].sort((a, b) => a.position - b.position);
  return {
    id: row.id,
    brand: row.brand,
    name: row.name,
    category: row.category,
    color: row.color,
    size: row.size,
    status: row.status,
    bought_price_cents: row.bought_price_cents,
    asking_price_cents: row.asking_price_cents,
    sold_price_cents: row.sold_price_cents,
    profit_cents: (row.sold_price_cents ?? row.asking_price_cents) - row.bought_price_cents,
    sold_at: row.sold_at,
    notes: row.notes,
    photos: photos.map((photo) => ({
      id: photo.id,
      position: photo.position,
      url: urls.get(photo.storage_path) ?? null,
      width: photo.width,
      height: photo.height,
    })),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

type TextRule = { max: number; required: boolean; label: string };

const TEXT_FIELDS: Record<string, TextRule> = {
  brand: { max: 120, required: true, label: "brand" },
  name: { max: 160, required: true, label: "name" },
  category: { max: 60, required: true, label: "category" },
  color: { max: 60, required: false, label: "color" },
  size: { max: 30, required: false, label: "size" },
  notes: { max: 2000, required: false, label: "notes" },
};

const PRICE_FIELDS: Record<string, { required: boolean; label: string }> = {
  bought_price_cents: { required: true, label: "bought price cents" },
  asking_price_cents: { required: true, label: "asking price cents" },
  sold_price_cents: { required: false, label: "sold price cents" },
};

/**
 * Validates an item body. For a create, required fields must be present; for an update
 * (partial), only the fields sent are checked. Messages match the Laravel API's.
 */
export function validateItem(body: Record<string, unknown>, mode: "create" | "update") {
  const errors: FieldErrors = {};
  const values: Record<string, unknown> = {};
  const fail = (field: string, message: string) => (errors[field] = [message]);

  for (const [field, rule] of Object.entries(TEXT_FIELDS)) {
    if (!(field in body)) {
      if (mode === "create" && rule.required) fail(field, `The ${rule.label} field is required.`);
      continue;
    }
    const value = body[field];
    if (value === null || value === "") {
      if (rule.required) fail(field, `The ${rule.label} field is required.`);
      else values[field] = null;
      continue;
    }
    if (typeof value !== "string") fail(field, `The ${rule.label} field must be a string.`);
    else if (value.trim().length > rule.max) fail(field, `The ${rule.label} field must not be greater than ${rule.max} characters.`);
    else values[field] = value.trim();
  }

  for (const [field, rule] of Object.entries(PRICE_FIELDS)) {
    if (!(field in body)) {
      if (mode === "create" && rule.required) fail(field, `The ${rule.label} field is required.`);
      continue;
    }
    const value = body[field];
    if (value === null) {
      if (rule.required) fail(field, `The ${rule.label} field is required.`);
      else values[field] = null;
      continue;
    }
    if (typeof value !== "number" || !Number.isInteger(value)) fail(field, `The ${rule.label} field must be an integer.`);
    else if (value < 0) fail(field, `The ${rule.label} field must be at least 0.`);
    else if (value > MAX_PRICE_CENTS) fail(field, `The ${rule.label} field must not be greater than ${MAX_PRICE_CENTS}.`);
    else values[field] = value;
  }

  if ("status" in body) {
    if (typeof body.status === "string" && (STATUSES as readonly string[]).includes(body.status)) values.status = body.status;
    else fail("status", "The selected status is invalid.");
  }

  return { values, errors };
}
