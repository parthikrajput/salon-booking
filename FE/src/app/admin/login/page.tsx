"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { Alert } from "@/components/ui/Alert";
import { checkAdmin } from "@/lib/api";
import { getSupabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const supabase = getSupabase();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (signInError) {
      setError(signInError.status === 400 ? "Wrong email or password." : "Could not log in. Please try again.");
      setBusy(false);
      return;
    }

    const result = await checkAdmin(data.session.access_token);
    if (result === "ok") {
      router.replace("/admin");
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    setError(result === "denied" ? "This account is not an admin." : "Cannot reach the server. Please try again.");
    setBusy(false);
  }

  return (
    <main className="grid min-h-dvh bg-ivory lg:grid-cols-2">
      <div className="flex flex-col items-center justify-center gap-4 bg-linear-to-br from-charcoal via-charcoal to-brass-deep p-8 text-center text-ivory">
        <Logo name="Salon admin" />
        <p className="hidden max-w-xs text-sm text-ivory/80 lg:block">Manage bookings, services, staff and your website.</p>
      </div>
      <div className="flex items-center justify-center p-4">
        <form onSubmit={submit} method="post" className="card w-full max-w-sm space-y-4">
          <h1 className="text-2xl">Admin Login</h1>
          {!supabase && (
            <Alert type="danger">Login is not set up yet. Please contact the person who set up this website.</Alert>
          )}
          <div>
            <label className="block text-sm font-medium" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="username" className="field mt-1" />
          </div>
          <div>
            <label className="block text-sm font-medium" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="field mt-1" />
          </div>
          {error && <Alert type="danger">{error}</Alert>}
          <button type="submit" disabled={busy || !supabase} aria-busy={busy} className="btn-dark w-full">
            {busy ? "Logging in..." : "Log in"}
          </button>
        </form>
      </div>
    </main>
  );
}
