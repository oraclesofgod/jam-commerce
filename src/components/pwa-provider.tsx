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
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const syncInstalledState = () => {
      setInstalled(displayMode.matches
        || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    };
    syncInstalledState();
    displayMode.addEventListener?.("change", syncInstalledState);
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

    // iOS Safari keeps its network path to avoid stale installed-shell rendering.
    const iosSafari = /iphone|ipad|ipod/i.test(navigator.userAgent)
      && !(window as Window & { MSStream?: unknown }).MSStream;
    if (iosSafari && "serviceWorker" in navigator) {
      void (async () => {
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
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
      displayMode.removeEventListener?.("change", syncInstalledState);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const requestInstall = useCallback(async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    // Only appinstalled or standalone display-mode confirms installation.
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
