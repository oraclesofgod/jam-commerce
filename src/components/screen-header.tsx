"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShoppingBag, UserRound } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import BrandMark from "@/components/brand-mark";
import { readCustomerIdentity } from "@/lib/customer-identity";
import { createProfileAvatarUrl } from "@/lib/profile-avatar";


export default function ScreenHeader({ title, back = false, backHref = "/", showAccount = true }: { title: string; back?: boolean; backHref?: string; showAccount?: boolean }) {
  const [avatar, setAvatar] = useState("");
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let alive = true;
    const cachedIdentity = readCustomerIdentity();
    if (cachedIdentity) {
      setSignedIn(true);
      if (cachedIdentity.avatar) {
        try {
          const cachedClient = getSupabaseBrowserClient();
          void createProfileAvatarUrl(cachedClient, cachedIdentity.avatar).then(url => {
            if (alive && url) setAvatar(url);
          });
        } catch {}
      }
    }
    let supabase: ReturnType<typeof getSupabaseBrowserClient>;
    try { supabase = getSupabaseBrowserClient(); } catch {
      if (!cachedIdentity) setSignedIn(false);
      setAvatar("");
      return () => { alive = false; };
    }
    const applyUser = (user: import("@supabase/supabase-js").User | null) => {
      if (!alive) return;
      setSignedIn(Boolean(user));
      if (user) {
        void createProfileAvatarUrl(supabase, user.user_metadata?.avatar_url)
          .then(url => { if (alive && url) setAvatar(url); });
      } else if (!cachedIdentity) {
        setAvatar("");
      }
    };
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" && !session?.user && cachedIdentity) return;
      applyUser(session?.user ?? null);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      applyUser(data.session?.user ?? null);
    }).catch(() => {
      // A temporary refresh/network failure must not flash a signed-out header.
      if (alive && !cachedIdentity) setSignedIn(false);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <header className="screen-header">
      {back ? (
        <Link href={backHref} className="screen-back" aria-label="Back"><ArrowLeft size={19} /></Link>
      ) : showAccount ? (
        signedIn ? (
          <Link href="/profile/" className="screen-mark screen-account-link" aria-label="Your account">
            {avatar ? <img src={avatar} alt="Your profile" className="screen-avatar-image" /> : <UserRound size={20} />}
          </Link>
        ) : (
          <Link href="/account/" className="screen-account-signin"><UserRound size={17}/><span>Sign in</span></Link>
        )
      ) : null}
      <div><BrandMark className="screen-brand-logo" /><h1>{title}</h1></div>
      <Link href="/bag/" className="screen-action" aria-label="Shopping bag" title="Shopping bag"><ShoppingBag size={18} /></Link>
    </header>
  );
}
