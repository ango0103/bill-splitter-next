"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/useSession";
import SetupNotice from "../SetupNotice";
import ThemeToggle from "../ThemeToggle";

type Tab = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const { loading, session } = useSession();
  const [tab, setTab] = useState<Tab>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already signed in → go straight to the splitter.
  useEffect(() => {
    if (!loading && session) router.replace("/");
  }, [loading, session, router]);

  if (!supabase) return <SetupNotice />;
  const client = supabase;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const creds = { email: email.trim(), password };
    const { data, error } =
      tab === "signin" ? await client.auth.signInWithPassword(creds) : await client.auth.signUp(creds);
    setBusy(false);
    if (error) return setError(error.message);
    if (!data.session) {
      // Only happens if "Confirm email" is still switched on in Supabase.
      return setError(
        "Account created, but Supabase is asking for email confirmation. Turn off “Confirm email” under Authentication → Sign In / Providers → Email, then sign in.",
      );
    }
    router.replace("/");
  };

  return (
    <main className="wrap narrow">
      <header className="top">
        <h1>Bill Splitter</h1>
        <ThemeToggle />
      </header>

      <section className="card">
        <div className="seg" role="tablist" aria-label="Sign in or create account">
          {(["signin", "signup"] as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? "on" : ""}
              onClick={() => {
                setTab(t);
                setError(null);
              }}
            >
              {t === "signin" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="form">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete={tab === "signin" ? "current-password" : "new-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {tab === "signup" && <small className="muted">At least 6 characters.</small>}
          </label>

          {error && (
            <p className="warn" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Please wait…" : tab === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>
      </section>
    </main>
  );
}
