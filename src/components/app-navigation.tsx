"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, LayoutGrid, Heart, CircleUserRound } from "lucide-react";

const items = [
  { href: "/", label: "Home", Icon: House },
  { href: "/catalog/", label: "Discover", Icon: LayoutGrid },
  { href: "/favorites/", label: "Saved", Icon: Heart },
  { href: "/profile/", label: "Account", Icon: CircleUserRound },
];

export default function AppNavigation() {
  const path = usePathname();
  const activeHref = path === "/" ? "/" :
    path.startsWith("/catalog") || path.startsWith("/item") ? "/catalog/" :
    path.startsWith("/favorites") ? "/favorites/" :
    ["/profile", "/orders", "/addresses", "/settings", "/account"].some(route => path.startsWith(route)) ? "/profile/" : "";
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {items.map(({ href, label, Icon }) => (
        <Link key={href} className={activeHref === href ? "nav-item selected" : "nav-item"} href={href} aria-current={activeHref === href ? "page" : undefined}>
          <span className="nav-icon-wrap"><Icon size={20} strokeWidth={1.8}/></span>
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
