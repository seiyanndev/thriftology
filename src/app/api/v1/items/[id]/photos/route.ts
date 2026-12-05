import { authenticate, storageUrl } from "@/lib/server/auth";
import { invalid, isUuid, json, noContent, notFound, readJson, serverError } from "@/lib/server/http";
import { CONTENT_TYPES, MAX_PHOTOS, PHOTO_BUCKET, VIEW_LINK_SECONDS } from "@/lib/server/items";

const UUID_PATTERN = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** Step 2: record a photo the browser has uploaded with a link from /photos/upload-url (201). */
export async function POST(request: Request, context: RouteContext<"/api/v1/items/[id]/photos">) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;
  const { id } = await context.params;
  if (!isUuid(id)) return notFound();

  const { data: item, error: itemError } = await caller.supabase.from("items").select("id").eq("id", id).is("deleted_at", null).maybeSingle();
  if (itemError) return serverError("reading an item", itemError);
  if (!item) return notFound();

  const body = await readJson(request);
  const path = typeof body?.path === "string" ? body.path : "";
  const extensions = Object.values(CONTENT_TYPES).join("|");
  const issuedHere = new RegExp(`^users/${caller.userId}/items/${id}/${UUID_PATTERN}\\.(${extensions})$`);
  if (!issuedHere.test(path)) return invalid({ path: ["The path must be an upload path issued for this item."] });

  const dimension = (value: unknown) => (Number.isInteger(value) && (value as number) > 0 && (value as number) <= 10000 ? (value as number) : null);

  const { data: photos, error: photosError } = await caller.supabase.from("item_photos").select("position, storage_path").eq("item_id", id);
  if (photosError) return serverError("reading photos", photosError);
  if (photos.some((photo) => photo.storage_path === path)) return invalid({ path: ["The path has already been taken."] });
  if (photos.length >= MAX_PHOTOS) return invalid({ photos: [`This item already has ${MAX_PHOTOS} photos. Delete one first.`] });

  // Confirm the upload arrived and is an image. supabase-js has no plain "info" call, so ask Storage directly.
  const head = await fetch(storageUrl(`object/authenticated/${PHOTO_BUCKET}/${path}`), {
    method: "HEAD",
    headers: { Authorization: `Bearer ${caller.token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "" },
  });
  if (!head.ok) return invalid({ path: ["No uploaded photo was found at this path. Upload the file first."] });

  const contentType = (head.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!CONTENT_TYPES[contentType]) {
    await caller.supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return invalid({ path: ["The uploaded file must be a JPEG, PNG or WebP image."] });
  }

  const nextPosition = photos.reduce((max, photo) => Math.max(max, photo.position), -1) + 1;
  const { data: photo, error } = await caller.supabase
    .from("item_photos")
    .insert({
      item_id: id,
      storage_path: path,
      position: nextPosition,
      content_type: contentType,
      size_bytes: Number(head.headers.get("content-length") ?? 0),
      width: dimension(body?.width),
      height: dimension(body?.height),
    })
    .select("id, position, storage_path, width, height")
    .single();
  if (error) {
    // The database's own photo limit (a race between two uploads).
    if (error.code === "P0001") return invalid({ photos: [error.message] });
    return serverError("recording a photo", error);
  }

  const { data: signed } = await caller.supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, VIEW_LINK_SECONDS);
  return json(
    { data: { id: photo.id, position: photo.position, url: signed?.signedUrl ?? null, width: photo.width, height: photo.height } },
    201,
  );
}

/**
 * Reorder an item's photos (204). Send { "order": [photoId, …] } listing every photo of the item
 * exactly once; the first becomes the cover.
 */
export async function PATCH(request: Request, context: RouteContext<"/api/v1/items/[id]/photos">) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;
  const { id } = await context.params;
  if (!isUuid(id)) return notFound();

  const { data: item, error: itemError } = await caller.supabase.from("items").select("id").eq("id", id).is("deleted_at", null).maybeSingle();
  if (itemError) return serverError("reading an item", itemError);
  if (!item) return notFound();

  const body = await readJson(request);
  const order = Array.isArray(body?.order) ? body.order : null;
  const { data: photos, error: photosError } = await caller.supabase.from("item_photos").select("id, position").eq("item_id", id);
  if (photosError) return serverError("reading photos", photosError);

  const current = new Set(photos.map((photo) => photo.id));
  const valid =
    order !== null &&
    order.length === current.size &&
    new Set(order).size === order.length &&
    order.every((photoId): photoId is string => typeof photoId === "string" && current.has(photoId));
  if (!valid) return invalid({ order: ["The order must list each of this item's photos exactly once."] });

  // At most 4 photos, so one small update each; only positions that change are written.
  for (const [position, photoId] of order.entries()) {
    if (photos.find((photo) => photo.id === photoId)?.position === position) continue;
    const { error } = await caller.supabase.from("item_photos").update({ position }).eq("id", photoId).eq("item_id", id);
    if (error) return serverError("reordering photos", error);
  }

  return noContent();
}
