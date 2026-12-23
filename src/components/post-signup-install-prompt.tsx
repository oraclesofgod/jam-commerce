"use client";
import { useEffect, useState } from "react";
import { Check, Download, Smartphone, X } from "lucide-react";
import { usePwaInstall } from "@/components/pwa-provider";

const KEY = "jam-show-install-after-auth";

export default function PostSignupInstallPrompt() {
  const { canPrompt, isIOS, installed, requestInstall } = usePwaInstall();
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    try { if (localStorage.getItem(KEY) === "1") setOpen(true); } catch {}
  }, []);

  function dismiss() {
    try { localStorage.removeItem(KEY); } catch {}
    setOpen(false);
  }
  async function install() {
    if (!canPrompt) { setHelp(true); return; }
    try { await requestInstall(); } finally { dismiss(); }
  }
  if (!open || installed) return null;
  return <div className="jam-install-overlay" role="dialog" aria-modal="true" aria-labelledby="jam-install-title">
    <section className="jam-install-dialog">
      <button className="jam-install-close" onClick={dismiss} aria-label="Not now"><X size={19}/></button>
      <span className="jam-install-symbol"><Smartphone size={25}/></span>
      <p className="eyebrow">YOUR JAM, ALWAYS CLOSE</p>
      <h2 id="jam-install-title">Make room for JAM.</h2>
      <p>Install JAM on your home screen for a more personal, full-screen shopping experience. You can also keep shopping in your browser.</p>
      {help ? <div className="jam-install-instructions">{isIOS ? "On iPhone: open this page in Safari, tap Share, then Add to Home Screen." : "On Android: open the browser menu (⋮), choose Install app or Add to Home screen, and confirm."}</div> : null}
      <button className="jam-install-confirm" onClick={install}>{canPrompt ? <><Download size={17}/> Install JAM</> : "Show me how to install"}</button>
      <button className="jam-install-later" onClick={dismiss}>Maybe later</button>
      <small><Check size={13}/> Installation is optional. Your account is ready either way.</small>
    </section>
  </div>;
}
