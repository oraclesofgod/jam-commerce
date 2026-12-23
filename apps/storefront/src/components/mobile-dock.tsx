"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBag } from "@/components/bag-provider";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const destinations = [
  { href: "/", label: "Home", symbol: "⌂" },
  { href: "/fragrance/", label: "Fragrance", symbol: "✳" },
  { href: "/search/", label: "Discover", symbol: "⌕" },
  { href: "/bag/", label: "My bag", symbol: "↗" },
];

export function MobileDock() {
  const pathname = usePathname() || "/";
  const { lines, hydrated } = useBag();
  const bagCount = lines.reduce((total, line) => total + line.quantity, 0);
  const routePath = basePath && pathname.startsWith(basePath) ? pathname.slice(basePath.length) || "/" : pathname;
  const currentPath = routePath.endsWith("/") ? routePath.slice(0, -1) || "/" : routePath;

  return (
    <nav className="mobile-dock" aria-label="Quick shopping navigation">
      {destinations.map((item) => {
        const target = item.href.endsWith("/") ? item.href.slice(0, -1) || "/" : item.href;
        const active = currentPath === target;
        return (
          <Link
            className={active ? "mobile-dock-link is-active" : "mobile-dock-link"}
            href={`${basePath}${item.href}`}
            key={item.href}
            aria-current={active ? "page" : undefined}
          >
            <span className="mobile-dock-symbol" aria-hidden="true">{item.symbol}</span>
            <span className="mobile-dock-label">{item.label}{item.href === "/bag/" && hydrated && bagCount > 0 ? ` · ${bagCount}` : ""}</span>
          </Link>
        );
      })}
    </nav>
  );
}
