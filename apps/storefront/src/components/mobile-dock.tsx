"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const destinations = [
  { href: "/", label: "Home", symbol: "⌂" },
  { href: "/fragrance/", label: "Fragrance", symbol: "✳" },
  { href: "/search/", label: "Discover", symbol: "⌕" },
  { href: "/bag/", label: "My bag", symbol: "↗" },
];

export function MobileDock() {
  const pathname = usePathname() || "/";
  const currentPath = pathname.replace(/\/+$/, "") || "/";

  return (
    <nav className="mobile-dock" aria-label="Quick shopping navigation">
      {destinations.map((item) => {
        const target = item.href.replace(/\/+$/, "") || "/";
        const active = currentPath === target;
        return (
          <Link
            className={active ? "mobile-dock-link is-active" : "mobile-dock-link"}
            href={`${basePath}${item.href}`}
            key={item.href}
            aria-current={active ? "page" : undefined}
          >
            <span className="mobile-dock-symbol" aria-hidden="true">{item.symbol}</span>
            <span className="mobile-dock-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
