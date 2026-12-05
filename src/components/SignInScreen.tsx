"use client";

import { Shirt } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { signInWithGoogle } from "@/lib/supabase";

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** A centered card for the screens around sign-in: loading, setup, and sign-in itself. */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark"><Shirt size={19} strokeWidth={2.2} /></div>
          <span className="auth-brand-name">thriftology</span>
        </div>
        {children}
      </section>
    </main>
  );
}

/** Supabase sends failed sign-ins back with ?error_description=… (or in the #fragment). */
function readSignInError(): string {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const description = params.get("error_description") ?? hash.get("error_description");
  const code = params.get("error_code") ?? hash.get("error_code") ?? params.get("error") ?? hash.get("error");
  if (!description && !code) return "";
  return `Google sign-in didn't finish: ${description ?? code}${description && code ? ` (${code})` : ""}`;
}

export function SignInScreen() {
  const [busy, setBusy] = useState(false);
  // Rendered only in the browser (after the session check), so reading the URL here is safe.
  const [error, setError] = useState(readSignInError);

  useEffect(() => {
    // Drop the error from the address bar so a reload or retry starts clean.
    if (window.location.search || window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const start = async () => {
    setBusy(true);
    setError("");
    // On success the browser leaves for Google, so there's nothing to reset.
    const { error: signInError } = await signInWithGoogle();
    if (signInError) {
      setError(signInError.message);
      setBusy(false);
    }
  };

  return (
    <AuthCard>
      <h1>Know what it&apos;s worth before you buy it.</h1>
      <p>Sign in to see your inventory, photos and sales.</p>
      <button className="google-button" onClick={start} disabled={busy}>
        <GoogleLogo /> {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      <small className="auth-note">
        Your inventory is private to your account. <Link href="/privacy">Privacy policy</Link>
      </small>
    </AuthCard>
  );
}
