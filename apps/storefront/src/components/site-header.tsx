"use client";

import { useBag } from "@/components/bag-provider";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const href = (path: string) => base + path;
const links = [
  { href: "/fragrance/", label: "Fragrance" },
  { href: "/accessories/", label: "Accessories" },
  { href: "/beauty/", label: "Beauty" },
  { href: "/gifting/", label: "Gifting" },
  { href: "/our-story/", label: "Our story" },
];

export function SiteHeader() {
  const { lines, hydrated } = useBag();
  const count = lines.reduce((total, line) => total + line.quantity, 0);
  return <header className="jam-app-header">
    <a className="jam-app-brand" href={href("/")} aria-label="JAM home"><strong>JAM<span>.</span></strong><small>JOMI'S AURA & MART</small></a>
    <nav className="jam-app-nav" aria-label="Shop categories">{links.map(link=><a href={href(link.href)} key={link.href}>{link.label}</a>)}</nav>
    <div className="jam-app-actions">
      <a className="jam-app-icon" href={href("/search/")} aria-label="Search catalogue"><span>⌕</span></a>
      <a className="jam-app-icon jam-app-bag" href={href("/bag/")} aria-label={"Shopping bag"+(hydrated&&count>0?", "+count+" items":"")}><span>▱</span>{hydrated&&count>0&&<i>{count}</i>}</a>
    </div>
  </header>;
}
