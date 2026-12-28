"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type Theme = "light" | "dark";
type ThemeContextValue = { theme: Theme; setTheme: (theme: Theme) => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);

function readTheme(): Theme {
  const active = document.documentElement.dataset.theme;
  if (active === "dark" || active === "light") return active;
  try {
    const saved = window.localStorage.getItem("jam-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Storage can be unavailable in private browsing; fall back to the OS preference.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    const initial = readTheme();
    applyTheme(initial);
    setThemeState(initial);

    const onStorage = (event: StorageEvent) => {
      if (event.key !== "jam-theme") return;
      const next: Theme = event.newValue === "dark" ? "dark" : "light";
      applyTheme(next);
      setThemeState(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = (next: Theme) => {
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
