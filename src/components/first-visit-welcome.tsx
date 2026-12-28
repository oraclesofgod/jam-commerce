"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { ArrowUpRight, Check, Crown, ShoppingBag } from "lucide-react";

const KEY = "jam-visitor-onboarding-v2";

export default function FirstVisitWelcome() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    try {
      if (localStorage.getItem(KEY)) return;
      // Resolve the already-persisted Supabase session without fetching a
      // separate dynamic module before showing the first-visit experience.
      void getSupabaseBrowserClient().auth.getSession().then(({ data, error }) => {
        if (!active) return;
        if (!error && data.session) {
          localStorage.setItem(KEY, "customer");
          setVisible(false);
        } else {
          setVisible(true);
        }
      }).catch(() => {
        if (active) setVisible(true);
      });
    } catch {
      if (active) setVisible(true);
    }
    return () => { active = false; };
  }, []);

  function continueAsGuest() {
    localStorage.setItem(KEY, "guest");
    setVisible(false);
    router.replace("/");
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

  if (!visible) return null;
  return (
    <div className="jam-welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="jam-welcome-title">
      <section className="jam-welcome-panel">
        <div className="jam-welcome-topline">
          <img className="jam-welcome-logo" src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/jam-mark-black.svg`} alt="JAM — Jomi’s Aura & Mart" width="76" height="52" />
          <span className="jam-welcome-edition">THE EXPERIENCE</span>
        </div>

        <div className="jam-welcome-editorial">
          <p className="eyebrow">GOOD TASTE STARTS HERE</p>
          <h2 id="jam-welcome-title">Make room for<br/><em>the things you love.</em></h2>
          <p className="jam-welcome-copy">Discover your next favourite. Shop your way, and make every visit feel considered.</p>
        </div>

        <div className="jam-welcome-choices">
          <button className="jam-welcome-option jam-welcome-primary" onClick={continueAsGuest}>
            <span className="jam-welcome-option-icon"><ShoppingBag size={19}/></span>
            <span className="jam-welcome-option-copy"><small>NO ACCOUNT NEEDED</small><strong>Explore as a guest</strong><span>Just browsing or making a one-time purchase.</span></span>
            <ArrowUpRight size={19} className="jam-welcome-arrow"/>
          </button>
          <button className="jam-welcome-option" onClick={becomeCustomer}>
            <span className="jam-welcome-option-icon"><Crown size={19}/></span>
            <span className="jam-welcome-option-copy"><small>THE JAM MEMBER EXPERIENCE</small><strong>Make JAM your regular store</strong><span>Save favourites, track orders and keep your details in one place.</span></span>
            <ArrowUpRight size={19} className="jam-welcome-arrow"/>
          </button>
        </div>

        <div className="jam-welcome-bottom">
          <span>Already part of JAM? <button onClick={signIn}>Sign in <ArrowUpRight size={13}/></button></span>
          <span className="jam-welcome-note"><Check size={13}/> Your choice. Your pace.</span>
        </div>
      </section>
    </div>
  );
}
