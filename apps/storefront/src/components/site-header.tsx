"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

const homeHref = process.env.NEXT_PUBLIC_BASE_PATH
  ? `${process.env.NEXT_PUBLIC_BASE_PATH}/`
  : "/";

const links = [
  { href: "#fragrance", label: "Fragrance" },
  { href: "#accessories", label: "Accessories" },
  { href: "#gifting", label: "Gifting" },
  { href: "#story", label: "Our world" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <div className="announcement">
        <span>JOMI&apos;S AURA & MART</span>
        <span>AN EXPRESSION OF EVERYDAY LUXURY</span>
        <span>MADE TO BE DISCOVERED</span>
      </div>
      <header className="site-header">
        <a className="wordmark" href={homeHref} aria-label="JAM home">
          <span className="wordmark-main">JAM<span className="wordmark-period">.</span></span>
          <span className="wordmark-sub">JOMI&apos;S AURA & MART</span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map((link) => <a href={link.href} key={link.href}>{link.label}</a>)}
        </nav>
        <div className="header-actions">
          <a href="#collections" aria-label="Browse collections">Discover</a>
          <a href="#collections" aria-label="View collections">Collections <span className="bag-count">↗</span></a>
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
              <a href={link.href} key={link.href} onClick={() => setMenuOpen(false)}>
                <span>0{index + 1}</span>{link.label}<span aria-hidden="true">↗</span>
              </a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
