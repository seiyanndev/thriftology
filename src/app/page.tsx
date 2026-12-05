"use client";

import { Loader2 } from "lucide-react";
import { AuthCard, SignInScreen } from "@/components/SignInScreen";
import { Workspace } from "@/components/Workspace";
import { useSession } from "@/lib/use-session";

export default function Home() {
  const session = useSession();

  if (session.status === "unconfigured") {
    return (
      <AuthCard>
        <h1>Setup needed</h1>
        <p>
          Copy <code>.env.example</code> to <code>.env.local</code>, fill in the two Supabase settings, then restart{" "}
          <code>npm run dev</code>. On Vercel, add them under Settings → Environment Variables and redeploy.
        </p>
      </AuthCard>
    );
  }

  if (session.status === "loading") {
    return (
      <AuthCard>
        <p className="auth-loading" role="status"><Loader2 size={18} className="spin" /> Checking your sign-in…</p>
      </AuthCard>
    );
  }

  if (session.status === "signed-out") return <SignInScreen />;

  // Keyed by user so a different account never sees the previous one's state.
  return <Workspace key={session.session.user.id} user={session.user} />;
}
