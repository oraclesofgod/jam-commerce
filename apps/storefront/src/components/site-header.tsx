"use client";

import { useBag } from "@/components/bag-provider";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const siteHref = (path: string) => basePath + path;
const links = [
  { href: "/fragrance/", label: "Fragrance" },
  { href: "/accessories/", label: "Accessories" },
  { href: "/beauty/", label: "Beauty" },
  { href: "/gifting/", label: "Gifting" },
  { href: "/our-story/", label: "Our story" },
];

export function SiteHeader() {
  const { lines, hydrated } = useBag();
  const bagCount = lines.reduce((total, line) => total + line.quantity, 0);
  return (
    <>
      <div className="jam-topline-v2"><span>JOMI'S AURA & MART</span><span>AN EXPRESSION OF EVERYDAY LUXURY</span><span>LAGOS · NIGERIA</span></div>
      <header className="jam-header-v2">
        <a className="jam-wordmark-v2" href={siteHref("/")} aria-label="JAM home"><strong>JAM<span>.</span></strong><small>JOMI'S AURA & MART</small></a>
        <nav className="jam-primary-nav-v2" aria-label="Main navigation">
          {links.map((link) => <a href={siteHref(link.href)} key={link.href}>{link.label}</a>)}
        </nav>
        <div className="jam-header-tools-v2">
          <a className="jam-tool-v2" href={siteHref("/search/")} aria-label="Search"><span>⌕</span><small>SEARCH</small></a>
          <a className="jam-bag-tool-v2" href={siteHref("/bag/")} aria-label="Shopping bag"><span>↗</span><small>BAG{hydrated && bagCount > 0 ? " · " + bagCount : ""}</small></a>
        </div>
      </header>
    </>
  );
}
