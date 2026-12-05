import { authenticate } from "@/lib/server/auth";
import { invalid, isUuid, json, noContent, notFound, readJson, serverError } from "@/lib/server/http";
import { ITEM_COLUMNS, itemResponse, signPhotoUrls, validateItem, type ItemRow } from "@/lib/server/items";

type Context = RouteContext<"/api/v1/items/[id]">;

// Another user's item, a deleted item and a malformed id all answer 404:
// row-level security hides other users' rows, so they look exactly like missing ones.

export async function GET(request: Request, context: Context) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;
  const { id } = await context.params;
  if (!isUuid(id)) return notFound();

  const { data, error } = await caller.supabase.from("items").select(ITEM_COLUMNS).eq("id", id).is("deleted_at", null).maybeSingle();
  if (error) return serverError("reading an item", error);
  if (!data) return notFound();

  const row = data as ItemRow;
  return json({ data: itemResponse(row, await signPhotoUrls(caller.supabase, [row])) });
}

/** Change any fields. The database records or clears the sale when the status changes. */
export async function PATCH(request: Request, context: Context) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;
  const { id } = await context.params;
  if (!isUuid(id)) return notFound();

  const body = await readJson(request);
  if (!body) return invalid({ body: ["Send the changes as a JSON object."] });
  const { values, errors } = validateItem(body, "update");
  if (Object.keys(errors).length) return invalid(errors);

  const query = Object.keys(values).length
    ? caller.supabase.from("items").update(values).eq("id", id).is("deleted_at", null).select(ITEM_COLUMNS).maybeSingle()
    : caller.supabase.from("items").select(ITEM_COLUMNS).eq("id", id).is("deleted_at", null).maybeSingle();
  const { data, error } = await query;
  if (error) return serverError("updating an item", error);
  if (!data) return notFound();

  const row = data as ItemRow;
  return json({ data: itemResponse(row, await signPhotoUrls(caller.supabase, [row])) });
}

/** Soft delete (204). Photos stay until the item is removed for good. */
export async function DELETE(request: Request, context: Context) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;
  const { id } = await context.params;
  if (!isUuid(id)) return notFound();

  const { data, error } = await caller.supabase
    .from("items")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();
  if (error) return serverError("deleting an item", error);
  if (!data) return notFound();

  return noContent();
}
