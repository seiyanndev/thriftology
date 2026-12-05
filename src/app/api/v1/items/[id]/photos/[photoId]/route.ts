import { authenticate } from "@/lib/server/auth";
import { isUuid, noContent, notFound, serverError } from "@/lib/server/http";
import { PHOTO_BUCKET } from "@/lib/server/items";

/** Delete a photo and its file (204). A photo of a different item answers 404. */
export async function DELETE(request: Request, context: RouteContext<"/api/v1/items/[id]/photos/[photoId]">) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;
  const { id, photoId } = await context.params;
  if (!isUuid(id) || !isUuid(photoId)) return notFound();

  const { data: photo, error } = await caller.supabase
    .from("item_photos")
    .select("id, storage_path")
    .eq("id", photoId)
    .eq("item_id", id)
    .maybeSingle();
  if (error) return serverError("reading a photo", error);
  if (!photo) return notFound();

  const { error: removeError } = await caller.supabase.storage.from(PHOTO_BUCKET).remove([photo.storage_path]);
  if (removeError) return serverError("deleting a photo file", removeError);

  const { error: deleteError } = await caller.supabase.from("item_photos").delete().eq("id", photoId);
  if (deleteError) return serverError("deleting a photo", deleteError);

  return noContent();
}
