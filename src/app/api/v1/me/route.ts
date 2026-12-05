import { authenticate } from "@/lib/server/auth";
import { invalid, json, notFound, readJson, serverError } from "@/lib/server/http";

const COLUMNS = "id, display_name, currency, created_at";

/** GET /api/v1/me — the signed-in user's profile (created by the database at sign-up). */
export async function GET(request: Request) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;

  const { data, error } = await caller.supabase.from("profiles").select(COLUMNS).eq("id", caller.userId).maybeSingle();
  if (error) return serverError("reading the profile", error);
  if (!data) return notFound();
  return json({ data });
}

/** PATCH /api/v1/me — display_name (max 80 characters) or currency (three-letter code). */
export async function PATCH(request: Request) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;

  const body = await readJson(request);
  if (!body) return invalid({ body: ["Send the changes as a JSON object."] });

  const values: Record<string, unknown> = {};
  if ("display_name" in body) {
    const name = body.display_name;
    if (name !== null && typeof name !== "string") return invalid({ display_name: ["The display name field must be a string."] });
    if (typeof name === "string" && name.trim().length > 80) {
      return invalid({ display_name: ["The display name field must not be greater than 80 characters."] });
    }
    values.display_name = typeof name === "string" && name.trim() ? name.trim() : null;
  }
  if ("currency" in body) {
    if (typeof body.currency !== "string" || !/^[A-Z]{3}$/.test(body.currency)) {
      return invalid({ currency: ["The currency field format is invalid."] });
    }
    values.currency = body.currency;
  }

  const query = Object.keys(values).length
    ? caller.supabase.from("profiles").update(values).eq("id", caller.userId).select(COLUMNS).maybeSingle()
    : caller.supabase.from("profiles").select(COLUMNS).eq("id", caller.userId).maybeSingle();
  const { data, error } = await query;
  if (error) return serverError("updating the profile", error);
  if (!data) return notFound();
  return json({ data });
}
