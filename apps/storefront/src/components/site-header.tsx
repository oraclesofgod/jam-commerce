"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useBag } from "@/components/bag-provider";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const siteHref = (path: string) => `${basePath}${path}`;

const links = [
  { href: "/fragrance/", label: "Fragrance" },
  { href: "/accessories/", label: "Accessories" },
  { href: "/beauty/", label: "Beauty" },
  { href: "/gifting/", label: "Gifting" },
  { href: "/our-story/", label: "Our story" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { lines, hydrated } = useBag();
  const bagCount = lines.reduce((total, line) => total + line.quantity, 0);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <>
      <div className="announcement">
        <span>JOMI&apos;S AURA & MART</span>
        <span>AN EXPRESSION OF EVERYDAY LUXURY</span>
        <span>MADE TO BE DISCOVERED</span>
      </div>
      <header className="site-header">
        <a className="wordmark" href={siteHref("/")} aria-label="JAM home">
          <span className="wordmark-main">JAM<span className="wordmark-period">.</span></span>
          <span className="wordmark-sub">JOMI&apos;S AURA & MART</span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map((link) => <a href={siteHref(link.href)} key={link.href}>{link.label}</a>)}
        </nav>
        <div className="header-actions">
          <a className="utility-link" href={siteHref("/search/")}>Search <span aria-hidden="true">⌕</span></a>
          <a className="utility-link" href={siteHref("/bag/")}>Bag{hydrated && bagCount > 0 ? ` (${bagCount})` : ""} <span aria-hidden="true">↗</span></a>
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span>{menuOpen ? "CLOSE" : "MENU"}</span>
            <span className={menuOpen ? "menu-icon menu-icon-open" : "menu-icon"} aria-hidden="true"><i /><i /></span>
          </button>
        </div>
      </header>
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-navigation"
            className="mobile-navigation"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <p className="eyebrow">EXPLORE THE JAM WORLD</p>
            {links.map((link, index) => (
              <a href={siteHref(link.href)} key={link.href} onClick={() => setMenuOpen(false)}>
                <span>0{index + 1}</span>{link.label}<span aria-hidden="true">↗</span>
              </a>
            ))}
            <div className="mobile-utilities">
              <a href={siteHref("/search/")} onClick={() => setMenuOpen(false)}>Search <span>⌕</span></a>
              <a href={siteHref("/bag/")} onClick={() => setMenuOpen(false)}>Shopping bag{hydrated && bagCount > 0 ? ` (${bagCount})` : ""} <span>↗</span></a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
