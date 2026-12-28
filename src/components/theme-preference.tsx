"use client";

import { Moon, Sun } from "lucide-react";
import { useJamTheme } from "@/components/theme-provider";

export default function ThemePreference() {
  const { theme, setTheme } = useJamTheme();
  const dark = theme === "dark";
  return (
    <section className="theme-preference" aria-label="Appearance preference">
      <span className="settings-icon">{dark ? <Moon size={19} /> : <Sun size={19} />}</span>
      <span className="settings-copy">
        <strong>Appearance</strong>
        <small>{dark ? "Dark mode is active" : "Light mode is active"}</small>
      </span>
      <div className="theme-switch" role="group" aria-label="Choose appearance">
        <button type="button" className={!dark ? "active" : ""} aria-pressed={!dark} onClick={() => setTheme("light")}><Sun size={15} /><span>Light</span></button>
        <button type="button" className={dark ? "active" : ""} aria-pressed={dark} onClick={() => setTheme("dark")}><Moon size={15} /><span>Dark</span></button>
      </div>
    </section>
  );
}
