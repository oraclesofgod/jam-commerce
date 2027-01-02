"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Aperture, Bookmark, CircleUserRound } from "lucide-react";

const items = [
  { href: "/", label: "Home", Icon: House },
  { href: "/catalog/", label: "Discover", Icon: Aperture },
  { href: "/favorites/", label: "Saved", Icon: Bookmark },
  { href: "/profile/", label: "Account", Icon: CircleUserRound },
];

export default function AppNavigation() {
  const path = usePathname();
  const activeHref = path === "/" ? "/" :
    path.startsWith("/catalog") || path.startsWith("/item") || path.startsWith("/fragrance-discovery") || path.startsWith("/gift-concierge") ? "/catalog/" :
    path.startsWith("/favorites") ? "/favorites/" :
    ["/profile", "/orders", "/addresses", "/settings", "/account"].some(route => path.startsWith(route)) ? "/profile/" : "";

  return (
    <nav className="bottom-nav jam-global-nav" aria-label="Main navigation">
      {items.map(({ href, label, Icon }) => {
        const active = activeHref === href;
        return (
          <Link
            key={href}
            href={href}
            className={active ? "nav-item selected" : "nav-item"}
            aria-current={active ? "page" : undefined}
            aria-label={label}
            data-active={active ? "true" : "false"}
          >
            <span className="nav-icon-wrap" aria-hidden="true">
              <Icon size={22} strokeWidth={active ? 2.1 : 1.55}/>
            </span>
            <span className="nav-label">{label}</span>
            <span className="nav-active-indicator" aria-hidden="true"/>
          </Link>
        );
      })}
    </nav>
  );
}
