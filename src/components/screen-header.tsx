"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShoppingBag, UserRound } from "lucide-react";
import { readCustomerIdentity } from "@/lib/customer-identity";

export default function ScreenHeader({ title, back = false, backHref = "/" }: { title: string; back?: boolean; backHref?: string }) {
  const [avatar, setAvatar] = useState("");

  useLayoutEffect(() => {
    const identity = readCustomerIdentity();
    try {
      setAvatar(identity?.avatar || localStorage.getItem("jam-profile-avatar") || "");
    } catch {
      setAvatar(identity?.avatar || "");
    }
  }, []);

  useEffect(() => {
    let alive = true;
    import("@/lib/supabase/client")
      .then(async ({ getSupabaseBrowserClient }) => {
        const { data } = await getSupabaseBrowserClient().auth.getSession();
        const remote = data.session?.user?.user_metadata?.avatar_url;
        if (alive && remote) setAvatar(String(remote));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <header className="screen-header">
      {back ? (
        <Link href={backHref} className="screen-back" aria-label="Back"><ArrowLeft size={19} /></Link>
      ) : (
        <div className="screen-mark">
          {avatar ? <Image src={avatar} alt="Your profile" fill sizes="42px" className="screen-avatar-image" /> : <UserRound size={20} />}
        </div>
      )}
      <div><p className="eyebrow">JOMI’S AURA & MART</p><h1>{title}</h1></div>
      <Link href="/bag/" className="screen-action" aria-label="Shopping bag" title="Shopping bag"><ShoppingBag size={18} /></Link>
    </header>
  );
}
