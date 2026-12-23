"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup" | "forgot" | "reset";

function accountRedirect(mode?: string) {
  const basePath = process.env.NODE_ENV === "production" ? "/jam-commerce" : "";
  return `${window.location.origin}${basePath}/account/${mode ? `?mode=${mode}` : ""}`;
}

export default function AccountPage() {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const requestedMode = searchParams.get("mode");
    if (requestedMode === "reset") setMode("reset");
  }, [searchParams]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: accountRedirect(),
          },
        });
        if (authError) throw authError;
        if (data.session) {
          window.location.assign(accountRedirect());
          return;
        }
        setMessage("Your account has been created. Check your email for the confirmation link before signing in.");
      } else if (mode === "signin") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        window.location.assign(accountRedirect());
        return;
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: accountRedirect("reset"),
        });
        if (authError) throw authError;
        setMessage("If an account exists for that email, a password reset link will arrive shortly.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage("Your password has been updated. You can now use your new password.");
        setPassword("");
        setMode("signin");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn't complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Mode, string> = {
    signin: "Welcome back.",
    signup: "Create your account.",
    forgot: "Reset your password.",
    reset: "Choose a new password.",
  };

  return (
    <main className="app-shell inner-screen account-screen">
      <header className="screen-header">
        <Link href="/profile/" className="screen-back" aria-label="Back to your space"><ArrowLeft size={19} /></Link>
        <div><p className="eyebrow">JOMI’S AURA & MART</p><h1>Your JAM account</h1></div>
      </header>

      <section className="account-intro">
        <div className="account-mark">J</div>
        <p className="eyebrow">YOUR PERSONAL SPACE</p>
        <h2>{titles[mode]}</h2>
        <p>{mode === "signup" ? "Create an account to keep your details and favourites together." : mode === "forgot" ? "Enter your email and we'll send a secure reset link if an account exists." : mode === "reset" ? "Your secure reset link has brought you here." : "Sign in to access your JAM account."}</p>
      </section>

      <form className="account-form" onSubmit={handleSubmit}>
        {mode === "signup" && (
          <label className="account-field">
            <span>Full name</span>
            <span className="account-input"><UserRound size={17} /><input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required /></span>
          </label>
        )}
        {mode !== "reset" && (
          <label className="account-field">
            <span>Email address</span>
            <span className="account-input"><Mail size={17} /><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></span>
          </label>
        )}
        {mode !== "forgot" && (
          <label className="account-field">
            <span>{mode === "reset" ? "New password" : "Password"}</span>
            <span className="account-input"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : mode === "reset" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "reset" ? "Enter your new password" : "At least 8 characters"} minLength={8} required /><button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
          </label>
        )}

        {error && <p className="account-feedback error" role="alert">{error}</p>}
        {message && <p className="account-feedback success" role="status"><CheckCircle2 size={17} />{message}</p>}

        <button className="account-submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : mode === "reset" ? "Update password" : "Sign in"}
        </button>
      </form>

      <div className="account-links">
        {mode === "signin" && <>
          <button type="button" onClick={() => { setMode("forgot"); setMessage(""); setError(""); }}>Forgot password?</button>
          <p>New to JAM? <button type="button" onClick={() => { setMode("signup"); setMessage(""); setError(""); }}>Create an account</button></p>
        </>}
        {mode === "signup" && <p>Already have an account? <button type="button" onClick={() => { setMode("signin"); setMessage(""); setError(""); }}>Sign in</button></p>}
        {mode === "forgot" && <p>Remembered your password? <button type="button" onClick={() => { setMode("signin"); setMessage(""); setError(""); }}>Back to sign in</button></p>}
        {mode === "reset" && <p><button type="button" onClick={() => { setMode("signin"); setMessage(""); setError(""); }}>Back to sign in</button></p>}
      </div>

      <p className="account-privacy">Your account information is protected by JAM's secure account services.</p>
    </main>
  );
}
