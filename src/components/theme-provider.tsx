"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type JamTheme = "signature" | "midnight" | "blush";
type ThemeContextValue = { theme: JamTheme; setTheme: (theme: JamTheme) => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);

function normalizeTheme(value: string | null): JamTheme {
  if (value === "midnight" || value === "dark") return "midnight";
  if (value === "blush") return "blush";
  return "signature";
}

function applyTheme(theme: JamTheme) {
  const root = document.documentElement;
  // Keep the legacy dark selector working while exposing a clean theme-pack name.
  root.dataset.theme = theme === "midnight" ? "dark" : theme;
  root.dataset.jamTheme = theme;
  root.style.colorScheme = theme === "midnight" ? "dark" : "light";
}

function readTheme(): JamTheme {
  try {
    const saved = window.localStorage.getItem("jam-theme");
    if (saved) return normalizeTheme(saved);
  } catch {
    // Storage may be unavailable; Signature remains the safe brand default.
  }
  return "signature";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<JamTheme>("signature");

  useEffect(() => {
    const initial = readTheme();
    applyTheme(initial);
    setThemeState(initial);

    const onStorage = (event: StorageEvent) => {
      if (event.key !== "jam-theme") return;
      const next = normalizeTheme(event.newValue);
      applyTheme(next);
      setThemeState(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = (next: JamTheme) => {
    applyTheme(next);
    setThemeState(next);
    try {
      window.localStorage.setItem("jam-theme", next);
    } catch {
      // The current page still changes theme when persistent storage is unavailable.
    }
  };

  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useJamTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useJamTheme must be used within ThemeProvider");
  return value;
}
