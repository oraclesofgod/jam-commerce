"use client";

import { useState } from "react";
import { Check, Download, Smartphone } from "lucide-react";
import { usePwaInstall } from "@/components/pwa-provider";

export default function PwaInstallCard() {
  const { canPrompt, isIOS, installed, requestInstall } = usePwaInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  async function handleInstall() {
    if (canPrompt) {
      try {
        await requestInstall();
      } catch {
        setShowInstructions(true);
      }
      return;
    }
    setShowInstructions((current) => !current);
  }

  return (
    <section className={showInstructions ? "pwa-install-card is-open" : "pwa-install-card"}>
      <span className="pwa-install-icon">{installed ? <Check size={21} /> : <Smartphone size={21} />}</span>
      <div className="pwa-install-copy">
        <strong>{installed ? "JAM is on your phone" : "Take JAM with you"}</strong>
        <p>{installed ? "Your shopping experience is ready from your home screen." : "Install our app for a quicker, full-screen way to return to your favourite finds."}</p>
      </div>
      <button type="button" className="pwa-install-action" onClick={handleInstall} disabled={installed}>
        {installed ? "Installed" : canPrompt ? <><Download size={14} /> Install</> : "How to install"}
      </button>
      {showInstructions && !installed && (
        <div className="pwa-install-help">
          {isIOS ? (
            <p><strong>On iPhone or iPad:</strong> Open this page in Safari, tap the Share icon, choose <strong>Add to Home Screen</strong>, then tap Add.</p>
          ) : (
            <p><strong>On Android:</strong> Open JAM in Chrome, tap the browser menu (⋮), then choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. Follow the confirmation prompt.</p>
          )}
          <p>You can keep shopping on the website if you prefer. Installing JAM is optional.</p>
        </div>
      )}
    </section>
  );
}
