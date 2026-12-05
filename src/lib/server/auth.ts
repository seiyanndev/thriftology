import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { unauthenticated } from "./http";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export type Caller = {
  /** Acts as the signed-in user, so row-level security limits it to their own rows and files. */
  supabase: SupabaseClient;
  userId: string;
  /** The raw access token, for the one Storage call supabase-js doesn't wrap. */
  token: string;
};

/**
 * Verifies the request's bearer token against the Supabase project's published signing keys
 * and returns a client scoped to that user, or a 401 response.
 */
export async function authenticate(request: Request): Promise<Caller | Response> {
  if (!supabaseUrl || !publishableKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set.");
  }

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return unauthenticated();

  const supabase = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  // Checks the signature (asymmetric keys, cached), expiry and issuer.
  const { data, error } = await supabase.auth.getClaims(token);
  const claims = data?.claims;
  if (error || !claims || claims.role !== "authenticated" || typeof claims.sub !== "string") {
    return unauthenticated();
  }

  return { supabase, userId: claims.sub, token };
}

export function storageUrl(path: string) {
  return `${supabaseUrl}/storage/v1/${path}`;
}

let adminClient: SupabaseClient | null = null;

/**
 * A client acting with the Supabase secret key (service_role), which bypasses row-level security.
 * Server-only, and used solely for things no user may do directly, such as the shared logo-check
 * counter. Null when SUPABASE_SECRET_KEY isn't set.
 */
export function serviceClient(): SupabaseClient | null {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !secretKey) return null;
  adminClient ??= createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return adminClient;
}
