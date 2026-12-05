import { authenticate } from "@/lib/server/auth";
import { invalid, json, serverError } from "@/lib/server/http";

function isTimezone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** GET /api/v1/stats/summary?timezone=Asia/Manila — dashboard numbers, computed in the database. */
export async function GET(request: Request) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;

  const timezone = new URL(request.url).searchParams.get("timezone") ?? "UTC";
  if (!isTimezone(timezone)) return invalid({ timezone: ["The timezone field must be a valid timezone."] });

  const { data, error } = await caller.supabase.rpc("stats_summary", { tz: timezone });
  if (error) return serverError("computing stats", error);

  return json({ data });
}
