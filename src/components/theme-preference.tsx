"use client";

import { Check, Moon, Palette, Sun } from "lucide-react";
import { useJamTheme, type JamTheme } from "@/components/theme-provider";

const themes: { id: JamTheme; name: string; description: string; paper: string; ink: string; accent: string }[] = [
  { id: "signature", name: "Signature", description: "Warm, minimal and timeless", paper: "#F8F7F4", ink: "#17232C", accent: "#A9D8ED" },
  { id: "midnight", name: "Midnight", description: "Deep, quiet and sophisticated", paper: "#151B20", ink: "#F1F3F2", accent: "#A9D8ED" },
  { id: "blush", name: "Blush", description: "Soft, expressive and elegant", paper: "#F8EFF0", ink: "#352C31", accent: "#E7AFC0" },
];

export default function ThemePreference() {
  const { theme, setTheme } = useJamTheme();
  return (
    <section className="theme-preference theme-pack-preference" aria-label="Appearance preference">
      <div className="theme-pack-heading">
        <span className="settings-icon"><Palette size={19} /></span>
        <span className="settings-copy"><strong>JAM Signature Themes</strong><small>Choose the atmosphere of your experience.</small></span>
      </div>
      <div className="theme-pack-grid" role="group" aria-label="Choose a JAM theme">
        {themes.map((item) => {
          const active = theme === item.id;
          return (
            <button key={item.id} type="button" className={`theme-pack-option ${active ? "active" : ""}`} aria-pressed={active} onClick={() => setTheme(item.id)}>
              <span className="theme-pack-swatches" aria-hidden="true">
                <i style={{ background: item.paper }} /><i style={{ background: item.ink }} /><i style={{ background: item.accent }} />
              </span>
              <span className="theme-pack-label"><strong>{item.name}</strong>{active && <Check size={14} />}</span>
              <small>{item.description}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}
