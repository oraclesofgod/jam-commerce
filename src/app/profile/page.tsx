"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, Heart, ShoppingBag, MapPin, Headphones, LogOut } from "lucide-react";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import PwaInstallCard from "@/components/pwa-install-card";

const rows = [
  { label: "My orders", sub: "Track and manage your purchases", href: "/bag/", Icon: ShoppingBag },
  { label: "Saved favourites", sub: "Your personal edit", href: "/favorites/", Icon: Heart },
  { label: "Delivery details", sub: "Addresses and preferences", href: "/profile/", Icon: MapPin },
  { label: "Help & support", sub: "We’re here to help", href: "mailto:hello@jomisAura.com", Icon: Headphones },
];

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [localAvatar, setLocalAvatar] = useState("");

  useEffect(() => {
    try { setLocalAvatar(localStorage.getItem("jam-profile-avatar") || ""); } catch {}
    let alive = true;
    let supabase: ReturnType<typeof getSupabaseBrowserClient>;
    try {
      supabase = getSupabaseBrowserClient();
      supabase.auth.getSession().then(({ data, error }) => {
        if (!alive) return;
        if (error) setAccountError(error.message);
        setUser(data.session?.user ?? null);
        setLoading(false);
      }).catch((cause: unknown) => {
        if (!alive) return;
        setAccountError(cause instanceof Error ? cause.message : "Unable to load your account.");
        setLoading(false);
      });
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (alive) setUser(session?.user ?? null);
      });
      return () => {
        alive = false;
        listener.subscription.unsubscribe();
      };
    } catch (cause) {
      setAccountError(cause instanceof Error ? cause.message : "Account services are not configured yet.");
      setLoading(false);
      return () => { alive = false; };
    }
  }, []);

  async function signOut() {
    setSigningOut(true);
    setAccountError("");
    try {
      const { error } = await getSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      setUser(null);
    } catch (cause) {
      setAccountError(cause instanceof Error ? cause.message : "Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  const displayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "JAM customer";

  return (
    <main className="app-shell inner-screen profile-screen">
      <header className="profile-page-heading"><p className="eyebrow">YOUR JAM ACCOUNT</p><h1>Your space</h1></header>
      <section className="profile-card">
        <div className="profile-avatar-large">{user?.user_metadata?.avatar_url || localAvatar ? <img src={String(user?.user_metadata?.avatar_url || localAvatar)} alt="" /> : user ? String(displayName).charAt(0).toUpperCase() : "J"}</div>
        <div>
          <p className="eyebrow">{user ? "YOUR JAM ACCOUNT" : "WELCOME TO JAM"}</p>
          <h2>{loading ? "Loading your space…" : user ? displayName : "Your personal space."}</h2>
          <p>{user ? user.email : "Keep your details and favourites together."}</p>
        </div>
      </section>
      <PwaInstallCard />

      {!loading && !user && (
        <div className="profile-auth-actions">
          <Link className="account-submit" href="/account/">Sign in to your account</Link>
          <p>New to JAM? <Link href="/account/?mode=signup">Create an account</Link></p>
        </div>
      )}
      {accountError && <p className="account-feedback error" role="alert">{accountError}</p>}

      <div className="profile-menu">
        {rows.map(({ label, sub, href, Icon }) => (
          <Link href={href} className="profile-menu-row" key={label}>
            <span className="profile-menu-icon"><Icon size={19} /></span>
            <span className="profile-menu-copy"><strong>{label}</strong><small>{sub}</small></span>
            <ChevronRight size={18} />
          </Link>
        ))}
        {user && (
          <button type="button" className="profile-menu-row profile-signout" onClick={signOut} disabled={signingOut}>
            <span className="profile-menu-icon"><LogOut size={19} /></span>
            <span className="profile-menu-copy"><strong>{signingOut ? "Signing out…" : "Sign out"}</strong><small>Securely end your session</small></span>
            <ChevronRight size={18} />
          </button>
        )}
      </div>

      <section className="profile-brand">
        <span>JAM / JOMI’S AURA & MART</span>
        <p>Good taste is in the details.</p>
        <Link href="/catalog/">Discover the collection <ArrowUpRight size={14} /></Link>
      </section>
    </main>
  );
}
