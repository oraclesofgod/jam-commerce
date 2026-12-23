"use client";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const href = (path: string) => base + path;

export function SiteHeader() {
  return <header className="jam-profile-header jam-shared-profile-header">
    <a className="jam-profile-identity" href={href("/")} aria-label="JAM home">
      <span className="jam-profile-avatar">J<span>.</span></span>
      <span><strong>Jomi's Aura & Mart</strong><small>Lagos, Nigeria</small></span>
    </a>
    <details className="jam-notification">
      <summary aria-label="JAM updates"><span>♧</span></summary>
      <div className="jam-notification-popover"><strong>You're all caught up.</strong><p>New collections and verified product arrivals will appear here.</p></div>
    </details>
  </header>;
}
