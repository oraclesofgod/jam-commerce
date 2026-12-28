"use client";
import Link from "next/link";
import ThemePreference from "@/components/theme-preference";
import BrandMark from "@/components/brand-mark";
import { Bell, ChevronRight, LockKeyhole, MapPin, ShieldCheck, UserRound } from "lucide-react";

const availableOptions = [
  { title: "Personal details", description: "View your JAM account information", icon: UserRound, href: "/profile/" },
  { title: "Delivery addresses", description: "Manage where your JAM orders arrive", icon: MapPin, href: "/addresses/" },
  { title: "Sign-in & password", description: "Manage access to your JAM account", icon: LockKeyhole, href: "/account/" },
];

const upcomingOptions = [
  { title: "Notifications", description: "Notification preferences are not available yet.", icon: Bell },
  { title: "Privacy & security", description: "Additional privacy controls are not available yet.", icon: ShieldCheck },
];

export default function SettingsPage() {
  return (
    <main className="app-shell inner-screen settings-screen">
      <header className="settings-page-heading"><BrandMark className="screen-brand-logo" /><div><p className="eyebrow">JOMI’S AURA & MART</p><h1>Settings</h1></div></header>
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
        {upcomingOptions.map(({ title, description, icon: Icon }) => (
          <div className="settings-row settings-row-disabled" key={title} aria-disabled="true">
            <span className="settings-icon"><Icon size={19} /></span>
            <span className="settings-copy"><strong>{title}</strong><small>{description}</small></span>
            <span className="settings-coming-soon">COMING SOON</span>
          </div>
        ))}
      </section>
      <div className="settings-note">
        <span>JOMI’S AURA & MART</span>
        <p>Thoughtful details. A more personal way to shop.</p>
      </div>
    </main>
  );
}
