"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBag } from "@/components/bag-provider";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const destinations = [
  { href: "/", label: "Home", symbol: "⌂", match: ["/"] },
  { href: "/search/", label: "Catalog", symbol: "⌕", match: ["/search", "/fragrance", "/accessories", "/beauty", "/gifting"] },
  { href: "/bag/", label: "Bag", symbol: "♡", match: ["/bag"] },
  { href: "/our-story/", label: "About", symbol: "◯", match: ["/our-story"] },
];

export function MobileDock() {
  const pathname = usePathname() || "/";
  const { lines, hydrated } = useBag();
  const count = lines.reduce((total, line) => total + line.quantity, 0);
  const path = base && pathname.startsWith(base) ? pathname.slice(base.length) || "/" : pathname;
  const normalized = path.endsWith("/") ? path.slice(0,-1) || "/" : path;
  return <nav className="mobile-dock" aria-label="Main navigation">{destinations.map(item=>{
    const active = item.match.some(match=>match==="/" ? normalized==="/" : normalized===match || normalized.startsWith(match+"/"));
    return <Link className={active?"mobile-dock-link is-active":"mobile-dock-link"} href={base+item.href} key={item.href} aria-current={active?"page":undefined}><span className="mobile-dock-symbol" aria-hidden="true">{item.symbol}</span><span className="mobile-dock-label">{item.label}{item.href==="/bag/"&&hydrated&&count>0?" · "+count:""}</span></Link>;
  })}</nav>;
}
