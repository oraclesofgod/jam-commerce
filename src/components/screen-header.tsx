"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShoppingBag, UserRound } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import BrandMark from "@/components/brand-mark";
import BrandMark from "@/components/brand-mark";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function ScreenHeader({ title, back = false, backHref = "/" }: { title: string; back?: boolean; backHref?: string }) {
  const [avatar, setAvatar] = useState("");
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let alive = true;
    let supabase: ReturnType<typeof getSupabaseBrowserClient>;
    try { supabase = getSupabaseBrowserClient(); } catch {
      setSignedIn(false); setAvatar("");
      return () => { alive = false; };
    }
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const user = data.session?.user ?? null;
      setSignedIn(Boolean(user));
      setAvatar(typeof user?.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : "");
    }).catch(() => {
      if (alive) { setSignedIn(false); setAvatar(""); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      const user = session?.user ?? null;
      setSignedIn(Boolean(user));
      setAvatar(typeof user?.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : "");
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
      ) : (
        signedIn ? (
          <Link href="/profile/" className="screen-mark screen-account-link" aria-label="Your account">
            {avatar ? <img src={avatar} alt="Your profile" className="screen-avatar-image" /> : <UserRound size={20} />}
          </Link>
        ) : (
          <Link href="/account/" className="screen-account-signin"><UserRound size={17}/><span>Sign in</span></Link>
        )
      )}
      <div><BrandMark className="screen-brand-logo" /><h1>{title}</h1></div>
      <Link href="/bag/" className="screen-action" aria-label="Shopping bag" title="Shopping bag"><ShoppingBag size={18} /></Link>
    </header>
  );
}
