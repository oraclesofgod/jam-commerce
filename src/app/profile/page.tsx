"use client";

import { useEffect, useRef, useState } from "react";
import { UserRound, Camera } from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import BrandMark from "@/components/brand-mark";
import Link from "next/link";
import { ChevronRight, Heart, ShoppingBag, MapPin, Headphones, LogOut, Settings, ArrowUpRight } from "lucide-react";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { saveCustomerIdentity } from "@/lib/customer-identity";
import { migrateLegacyProfileAvatar } from "@/lib/profile-avatar";

const rows = [
  { label: "My orders", sub: "Track and manage your purchases", href: "/orders/", Icon: ShoppingBag },
  { label: "Saved favourites", sub: "Your personal edit", href: "/favorites/", Icon: Heart },
  { label: "Delivery details", sub: "Addresses and preferences", href: "/addresses/", Icon: MapPin },
  { label: "Settings", sub: "Personalise your JAM experience", href: "/settings/", Icon: Settings },
  { label: "Help & support", sub: "We’re here to help", href: "mailto:hello@jomisAura.com", Icon: Headphones },
];

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [rewardsActive, setRewardsActive] = useState(false);
  const [rewardsBalance, setRewardsBalance] = useState<number | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const avatarInput = useRef<HTMLInputElement>(null);
  const avatarUrl = typeof user?.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : "";

  useEffect(() => {
    let alive = true;
    let supabase: ReturnType<typeof getSupabaseBrowserClient>;
    try {
      supabase = getSupabaseBrowserClient();
      supabase.auth.getSession().then(async ({ data, error }) => {
        if (!alive) return;
        if (error) setAccountError(error.message);
        const currentUser = data.session?.user ?? null;
        if (!alive) return;
        setUser(currentUser);
        saveCustomerIdentity(currentUser);
        setLoading(false);
        if (currentUser) {
          void migrateLegacyProfileAvatar(currentUser).then((updatedUser) => {
            if (!alive) return;
            setUser(updatedUser);
            saveCustomerIdentity(updatedUser);
          });
          const { data: membership } = await supabase.from("admin_users").select("role").eq("user_id", currentUser.id).maybeSingle();
          if (alive) setIsAdmin(!!membership);
          const [{ data: rewardsSettings }, { data: balanceData }] = await Promise.all([
            supabase.from("rewards_program_settings").select("program_active, earning_enabled, redemption_enabled").eq("id", true).maybeSingle(),
            supabase.rpc("get_my_rewards_balance"),
          ]);
          if (alive) {
            setRewardsActive(!!rewardsSettings?.program_active && !!(rewardsSettings?.earning_enabled || rewardsSettings?.redemption_enabled));
            setRewardsBalance(typeof balanceData === "number" ? balanceData : Number(balanceData ?? 0));
          }
        }
      }).catch((cause: unknown) => {
        if (!alive) return;
        setAccountError(cause instanceof Error ? cause.message : "Unable to load your account.");
        setLoading(false);
      });
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (alive) { setUser(session?.user ?? null); saveCustomerIdentity(session?.user ?? null); if (!session?.user) setIsAdmin(false); }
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
      saveCustomerIdentity(null);
    } catch (cause) {
      setAccountError(cause instanceof Error ? cause.message : "Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "JAM customer";
  const accountEmail = user?.email || "";

  async function uploadAvatar(file?: File) {
    if (!file || !user) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setAccountError("Choose a JPG, PNG or WebP image."); return; }
    if (file.size > 5 * 1024 * 1024) { setAccountError("Choose an image smaller than 5 MB."); return; }
    setAvatarBusy(true); setAccountError("");
    try {
      const supabase = getSupabaseBrowserClient();
      const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = user.id + "/profile-" + Date.now() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("jam-customer-media").upload(path, file, { contentType: file.type, cacheControl: "3600" });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("jam-customer-media").getPublicUrl(path);
      const { data: updated, error: updateError } = await supabase.auth.updateUser({ data: { avatar_url: data.publicUrl } });
      if (updateError) throw updateError;
      const { error: profileError } = await supabase.from("customer_profiles").update({ avatar_path: data.publicUrl }).eq("id", user.id);
      if (profileError) throw profileError;
      if (avatarUrl) {
        const marker = "/object/public/jam-customer-media/";
        const previousPath = avatarUrl.includes(marker) ? decodeURIComponent(avatarUrl.split(marker)[1].split("?")[0]) : "";
        if (previousPath && previousPath.startsWith(user.id + "/")) {
          await supabase.storage.from("jam-customer-media").remove([previousPath]);
        }
      }
      setUser(updated.user);
      saveCustomerIdentity(updated.user);
    } catch (cause) {
      setAccountError(cause instanceof Error ? cause.message : "Unable to save your profile photo.");
    } finally { setAvatarBusy(false); if (avatarInput.current) avatarInput.current.value = ""; }
  }

  return (
    <main className="app-shell inner-screen profile-screen">
      <header className="screen-header jam-profile-heading"><div><BrandMark className="screen-brand-logo" /><h1>Your account</h1></div><Link href="/bag/" className="screen-action" aria-label="Shopping bag"><ShoppingBag size={18} /></Link></header>
      <section className="profile-card">
        <div className="profile-avatar-wrap"><div className="profile-avatar-large">{avatarUrl ? <img src={avatarUrl} alt="Your profile photo" /> : <UserRound size={31}/>}</div>{user && <><input ref={avatarInput} className="profile-avatar-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void uploadAvatar(event.target.files?.[0])}/><button type="button" className="profile-avatar-edit" onClick={() => avatarInput.current?.click()} disabled={avatarBusy} aria-label="Change profile photo"><Camera size={15}/></button></>}</div>
        <div>
          <p className="eyebrow">{user ? "YOUR JAM ACCOUNT" : loading ? "" : "WELCOME TO JAM"}</p>
          <h2>{user ? displayName : loading ? "" : "Your personal space."}</h2>
          <p>{user ? accountEmail : loading ? "" : "Keep your details and favourites together."}</p>
        </div>
        <Link href="/bag/" className="profile-card-bag" aria-label="Open shopping bag" title="Shopping bag"><ShoppingBag size={19}/><span>Bag</span></Link>
      </section>

      {!loading && !user && (
        <div className="profile-auth-actions">
          <Link className="account-submit" href="/account/">Sign in to your account</Link>
          <p>New to JAM? <Link href="/account/?mode=signup">Create an account</Link></p>
        </div>
      )}
      {accountError && <p className="account-feedback error" role="alert">{accountError}</p>}
      {user && <section className="profile-rewards-card" aria-label="JAM Rewards"><div className="profile-rewards-symbol">J</div><div className="profile-rewards-copy"><p className="eyebrow">THE JAM LOYALTY EXPERIENCE</p><h3>JAM Rewards</h3><p>{rewardsActive ? "Your rewards balance" : "A little something for every return. Your rewards experience is being prepared."}</p></div>{rewardsActive && <strong>{(rewardsBalance ?? 0).toLocaleString("en-NG")} <small>pts</small></strong>}<span className="profile-rewards-status">{rewardsActive ? "ACTIVE" : "COMING SOON"}</span></section>}

      <div className="profile-menu">
        {rows.map(({ label, sub, href, Icon }) => (
          <Link href={href} className="profile-menu-row" key={label}>
            <span className="profile-menu-icon"><Icon size={19} /></span>
            <span className="profile-menu-copy"><strong>{label}</strong><small>{sub}</small></span>
            <ChevronRight size={18} />
          </Link>
        ))}
        {isAdmin && <Link href="/control-room/" className="profile-menu-row"><span className="profile-menu-icon"><Settings size={19}/></span><span className="profile-menu-copy"><strong>JAM Control Room</strong><small>Manage products and storefront listings</small></span><ChevronRight size={18}/></Link>}
        {user && (
          <button type="button" className="profile-menu-row profile-signout" onClick={signOut} disabled={signingOut}>
            <span className="profile-menu-icon"><LogOut size={19} /></span>
            <span className="profile-menu-copy"><strong>{signingOut ? "Signing out…" : "Sign out"}</strong><small>Securely end your session</small></span>
            <ChevronRight size={18} />
          </button>
        )}
      </div>
      <section className="profile-brand"><span>JAM / YOUR SPACE</span><p>A little more personal.<br/><em>Every detail, just for you.</em></p><Link href="/catalog/">Continue exploring <ArrowUpRight size={14}/></Link></section>
      <AppNavigation />
    </main>
  );
}
