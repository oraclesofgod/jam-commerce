"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBag } from "@/components/bag-provider";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const destinations = [
  { href: "/", label: "Home", icon: "home", match: ["/"] },
  { href: "/search/", label: "Catalog", icon: "search", match: ["/search", "/fragrance", "/accessories", "/beauty", "/gifting"] },
  { href: "/bag/", label: "Bag", icon: "bag", match: ["/bag"] },
  { href: "/our-story/", label: "Profile", icon: "profile", match: ["/our-story"] },
];

function DockIcon({name,active}:{name:string;active:boolean}) {
  const stroke=active?"#282d2f":"#a1a5a5";
  if(name==="home") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 10.5 12 3.7l8.5 6.8v8.2a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8z" fill={active?stroke:"none"} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round"/><path d="M9.5 20.5v-6h5v6" stroke={active?"#fff":stroke} strokeWidth="1.4" fill="none"/></svg>;
  if(name==="search") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="7.2" fill="none" stroke={stroke} strokeWidth="1.6"/><path d="m16.1 16.1 4.2 4.2" stroke={stroke} strokeWidth="1.6" strokeLinecap="round"/></svg>;
  if(name==="bag") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h14l1 12H4z" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round"/><path d="M9 9V6.8a3 3 0 0 1 6 0V9" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5" fill="none" stroke={stroke} strokeWidth="1.5"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"/></svg>;
}

export function MobileDock() {
  const pathname = usePathname() || "/";
  const { lines, hydrated } = useBag();
  const count = lines.reduce((total, line) => total + line.quantity, 0);
  const path = base && pathname.startsWith(base) ? pathname.slice(base.length) || "/" : pathname;
  const normalized = path.endsWith("/") ? path.slice(0,-1) || "/" : path;
  return <nav className="mobile-dock" aria-label="Main navigation">{destinations.map(item=>{
    const active = item.match.some(match=>match==="/" ? normalized==="/" : normalized===match || normalized.startsWith(match+"/"));
    return <Link className={active?"mobile-dock-link is-active":"mobile-dock-link"} href={base+item.href} key={item.href} aria-current={active?"page":undefined}><span className="mobile-dock-symbol"><DockIcon name={item.icon} active={active}/>{item.href==="/bag/"&&hydrated&&count>0?<i>{count}</i>:null}</span><span className="mobile-dock-label">{item.label}</span></Link>;
  })}</nav>;
}
