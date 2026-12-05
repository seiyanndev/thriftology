import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Written out in full so Next.js inlines them into the browser bundle at build time.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
/** The app's own server routes (same origin). Override only to point at a different deployment. */
export const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

/** False until the two Supabase NEXT_PUBLIC_ variables are set (see .env.example). */
export const isConfigured = Boolean(supabaseUrl && publishableKey);

let client: SupabaseClient | null = null;

/** The browser's Supabase client, created on first use so it never runs during server rendering. */
export function getSupabase(): SupabaseClient {
  if (!supabaseUrl || !publishableKey) {
    throw new Error("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  }
  client ??= createClient(supabaseUrl, publishableKey, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}

export function signInWithGoogle() {
  return getSupabase().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin },
  });
}

export function signOut() {
  return getSupabase().auth.signOut();
}
