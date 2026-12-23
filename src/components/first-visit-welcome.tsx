"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, ShoppingBag, UserRound } from "lucide-react";

const KEY = "jam-visitor-onboarding-v1";

export default function FirstVisitWelcome() {
  const pathname = usePathname();
  const router = useRouter();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
      import("@/lib/supabase/client").then(({ getSupabaseBrowserClient }) =>
        getSupabaseBrowserClient().auth.getSession()
      ).then(({ data }) => {
        if (data.session) localStorage.setItem(KEY, "customer");
        else setVisible(true);
      }).catch(() => setVisible(true));
    } catch { setVisible(true); }
  }, []);

  function continueAsGuest() {
    localStorage.setItem(KEY, "guest");
    setVisible(false);
  }
  function becomeCustomer() {
    localStorage.setItem(KEY, "customer");
    setVisible(false);
    router.push("/account/?mode=signup");
  }
  function signIn() {
    localStorage.setItem(KEY, "customer");
    setVisible(false);
    router.push("/account/?mode=signin");
  }

  if (!visible || pathname === "/account/" && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("mode")) return null;
  return <div className="jam-welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="jam-welcome-title">
    <section className="jam-welcome-panel">
      <div className="jam-welcome-brand"><span><UserRound size={22}/></span><div><small>WELCOME TO</small><strong>JOMI’S AURA & MART</strong></div></div>
      <p className="eyebrow">A LITTLE SOMETHING FOR YOU</p>
      <h2 id="jam-welcome-title">How would you like to shop with us?</h2>
      <p className="jam-welcome-copy">Whether this is a quick find or the beginning of a favourite ritual, there’s a place for you at JAM.</p>
      <button className="jam-welcome-option jam-welcome-primary" onClick={continueAsGuest}>
        <span><strong>Just shopping today</strong><small>I'm here for a one-time purchase. Let me explore.</small></span><ArrowUpRight size={19}/>
      </button>
      <button className="jam-welcome-option" onClick={becomeCustomer}>
        <span><strong>Make JAM my regular store</strong><small>Create your personal space and keep your details, orders and favourites together.</small></span><ArrowUpRight size={19}/>
      </button>
      <button className="jam-welcome-signin" onClick={signIn}>Already a JAM customer? <strong>Sign in</strong></button>
      <div className="jam-welcome-foot"><ShoppingBag size={14}/> Your shopping journey. Your choice.</div>
    </section>
  </div>;
}
