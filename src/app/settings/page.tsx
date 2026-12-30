"use client";
import Link from "next/link";
import ThemePreference from "@/components/theme-preference";
import { ChevronRight, LockKeyhole } from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";

const availableOptions = [
  { title: "Sign-in & password", description: "Manage access to your JAM account", icon: LockKeyhole, href: "/account/" },
];

export default function SettingsPage() {
  return (
    <main className="app-shell inner-screen settings-screen">
      <ScreenHeader title="Settings" back backHref="/profile/" />
      <div className="settings-intro">
        <p className="eyebrow">MAKE JAM YOURS</p>
        <h2>Your preferences,<br /><em>your way.</em></h2>
        <p>Keep your shopping experience feeling just right.</p>
      </div>
      <section className="settings-list" aria-label="Account settings">
        <ThemePreference />
        {availableOptions.map(({ title, description, icon: Icon, href }) => (
          <Link href={href} className="settings-row" key={title}>
            <span className="settings-icon"><Icon size={19} /></span>
            <span className="settings-copy"><strong>{title}</strong><small>{description}</small></span>
            <ChevronRight size={18} />
          </Link>
        ))}
      </section>
      <div className="settings-note">
        <span>JOMI’S AURA & MART</span>
        <p>Thoughtful details. A more personal way to shop.</p>
      </div>
      <AppNavigation />
    </main>
  );
}
