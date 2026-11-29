import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { getSupabase, isConfigured } from "./supabase";
import type { AppUser } from "./types";

export type SessionState =
  | { status: "unconfigured" }
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "signed-in"; session: Session; user: AppUser };

function toAppUser(session: Session): AppUser {
  const metadata = session.user.user_metadata ?? {};
  const email = session.user.email ?? "";
  const name = String(metadata.full_name ?? metadata.name ?? email.split("@")[0] ?? "there");
  return { name, firstName: name.split(" ")[0] || name, email };
}

function toState(session: Session | null): SessionState {
  return session ? { status: "signed-in", session, user: toAppUser(session) } : { status: "signed-out" };
}

/** The Supabase session, kept up to date as the user signs in, out, or their token refreshes. */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>(isConfigured ? { status: "loading" } : { status: "unconfigured" });

  useEffect(() => {
    if (!isConfigured) return;
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => setState(toState(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState(toState(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  return state;
}
