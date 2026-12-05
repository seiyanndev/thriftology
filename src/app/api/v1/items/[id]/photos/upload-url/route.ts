import { authenticate } from "@/lib/server/auth";
import { invalid, isUuid, json, notFound, readJson, serverError } from "@/lib/server/http";
import { CONTENT_TYPES, MAX_PHOTOS, PHOTO_BUCKET, UPLOAD_LINK_SECONDS } from "@/lib/server/items";

/**
 * Step 1 of adding a photo: a one-time link the browser PUTs the file to, straight to Supabase Storage.
 * Step 2 is POST /api/v1/items/{id}/photos with the returned path.
 */
export async function POST(request: Request, context: RouteContext<"/api/v1/items/[id]/photos/upload-url">) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;
  const { id } = await context.params;
  if (!isUuid(id)) return notFound();

  const { data: item, error: itemError } = await caller.supabase.from("items").select("id").eq("id", id).is("deleted_at", null).maybeSingle();
  if (itemError) return serverError("reading an item", itemError);
  if (!item) return notFound();

  const body = await readJson(request);
  const contentType = typeof body?.content_type === "string" ? body.content_type : "";
  const extension = CONTENT_TYPES[contentType];
  if (!extension) return invalid({ content_type: ["The selected content type is invalid."] });

  const { count, error: countError } = await caller.supabase.from("item_photos").select("id", { count: "exact", head: true }).eq("item_id", id);
  if (countError) return serverError("counting photos", countError);
  if ((count ?? 0) >= MAX_PHOTOS) return invalid({ photos: [`This item already has ${MAX_PHOTOS} photos. Delete one first.`] });

  // The user's own folder: Storage policies only let them write under users/<their id>/.
  const path = `users/${caller.userId}/items/${id}/${crypto.randomUUID()}.${extension}`;
  const { data, error } = await caller.supabase.storage.from(PHOTO_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return serverError("creating an upload link", error);

  return json({
    data: { path, upload_url: data.signedUrl, method: "PUT", content_type: contentType, expires_in: UPLOAD_LINK_SECONDS },
  });
}
