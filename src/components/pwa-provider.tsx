"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}
interface PwaContextValue {
  canPrompt: boolean;
  isIOS: boolean;
  installed: boolean;
  requestInstall: () => Promise<void>;
}
const PwaContext = createContext<PwaContextValue>({
  canPrompt: false,
  isIOS: false,
  installed: false,
  requestInstall: async () => {},
});

export function PwaProvider({ children }: { children: ReactNode }) {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent) && !("MSStream" in window));

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    // iOS Safari has shown inconsistent rendering when the installed PWA's
    // service worker serves a stale app shell. Keep Safari on the network path:
    // unregister any older JAM worker and remove its shell caches. Native Safari
    // still loads the fully styled storefront; only offline caching is disabled.
    const iosSafari = /iphone|ipad|ipod/i.test(navigator.userAgent)
      && !(window as Window & { MSStream?: unknown }).MSStream;
    if (iosSafari && "serviceWorker" in navigator) {
      void (async () => {
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
        // Match the actual deployment scope: GitHub Pages uses /jam-commerce/,
        // while Vercel uses /. The old hard-coded Pages-only check left a
        // root-scoped Vercel worker active in iOS Safari.
        const expectedScopePath = `${basePath}/`;
        const registrations = await navigator.serviceWorker.getRegistrations();
        const jamRegistrations = registrations.filter(
          (registration) => new URL(registration.scope).pathname === expectedScopePath
        );
        const unregisterResults = await Promise.all(
          jamRegistrations.map((registration) => registration.unregister())
        );
        const releasedJamWorker = unregisterResults.some(Boolean);
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys
            .filter((key) => key.startsWith("jam-shell-"))
            .map((key) => caches.delete(key)));
        }
        // Reload once after releasing an already-controlling legacy worker.
        const reloadKey = "jam-ios-worker-released-v1";
        if (releasedJamWorker && navigator.serviceWorker.controller && !sessionStorage.getItem(reloadKey)) {
          sessionStorage.setItem(reloadKey, "1");
          window.location.reload();
        }
      })().catch((error) => console.error("JAM Safari cache cleanup failed:", error));
    } else if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      navigator.serviceWorker.register(`${basePath}/sw.js`, { scope: `${basePath}/` })
        .then((registration) => registration.update())
        .catch((error) => console.error("JAM offline support could not be registered:", error));
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const requestInstall = useCallback(async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setInstallEvent(null);
  }, [installEvent]);

  const value = useMemo(() => ({
    canPrompt: Boolean(installEvent),
    isIOS,
    installed,
    requestInstall,
  }), [installEvent, isIOS, installed]);

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwaInstall() {
  return useContext(PwaContext);
}
