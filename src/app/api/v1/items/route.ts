import { authenticate } from "@/lib/server/auth";
import { invalid, json, readJson, serverError } from "@/lib/server/http";
import { ITEM_COLUMNS, itemResponse, signPhotoUrls, validateItem, type ItemRow } from "@/lib/server/items";

const DEFAULT_PER_PAGE = 24;

/** GET /api/v1/items?status=&category=&per_page=&page= — the user's items, newest first, with photos. */
export async function GET(request: Request) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;

  const params = new URL(request.url).searchParams;
  const perPage = Number(params.get("per_page") ?? DEFAULT_PER_PAGE);
  const page = Number(params.get("page") ?? 1);
  const status = params.get("status");
  if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) {
    return invalid({ per_page: ["The per page field must be between 1 and 100."] });
  }
  if (!Number.isInteger(page) || page < 1) return invalid({ page: ["The page field must be at least 1."] });
  if (status && !["draft", "listed", "sold"].includes(status)) return invalid({ status: ["The selected status is invalid."] });

  let query = caller.supabase
    .from("items")
    .select(ITEM_COLUMNS, { count: "exact" })
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * perPage, page * perPage - 1);
  if (status) query = query.eq("status", status);
  const category = params.get("category");
  if (category) query = query.eq("category", category);

  const { data, count, error } = await query;
  if (error) return serverError("listing items", error);

  const rows = (data ?? []) as ItemRow[];
  const urls = await signPhotoUrls(caller.supabase, rows);
  const total = count ?? rows.length;
  return json({
    data: rows.map((row) => itemResponse(row, urls)),
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(total / perPage)), per_page: perPage, total },
  });
}

/** POST /api/v1/items — add an item (201). New items are drafts unless status is sent. */
export async function POST(request: Request) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;

  const body = await readJson(request);
  if (!body) return invalid({ body: ["Send the item as a JSON object."] });
  const { values, errors } = validateItem(body, "create");
  if (Object.keys(errors).length) return invalid(errors);

  const { data, error } = await caller.supabase.from("items").insert(values).select(ITEM_COLUMNS).single();
  if (error) return serverError("creating an item", error);

  return json({ data: itemResponse(data as ItemRow, new Map()) }, 201);
}
