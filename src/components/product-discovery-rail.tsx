"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useMemo, useState } from "react";
import { ArrowUpRight, Clock3, Sparkles, Heart } from "lucide-react";
import { money } from "@/lib/products";
import { useCatalogProducts, type StoreProduct } from "@/lib/catalog";

const RECENT_KEY = "jam-recently-viewed-v1";
const FAVORITES_KEY = "jam-favorites";
const FAVORITES_EVENT = "jam:favorites-updated";

type Props = { mode: "recent" | "related" | "favorites"; currentSlug?: string };

export function saveFavorites(slugs: string[]) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(slugs)); } catch {}
  window.dispatchEvent(new Event(FAVORITES_EVENT));
}

export function recordRecentlyViewed(slug: string) {
  if (!slug || typeof window === "undefined") return;
  try {
    const stored = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    const previous = Array.isArray(stored) ? stored.filter((item): item is string => typeof item === "string") : [];
    localStorage.setItem(RECENT_KEY, JSON.stringify([slug, ...previous.filter(item => item !== slug)].slice(0, 8)));
  } catch {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify([slug])); } catch {}
  }
}

export default function ProductDiscoveryRail({ mode, currentSlug = "" }: Props) {
  const { products } = useCatalogProducts();
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const [favoriteSlugs, setFavoriteSlugs] = useState<string[]>([]);

  useLayoutEffect(() => {
    const sync = () => {
      try {
        const recent = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
        const favorites = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
        setRecentSlugs(Array.isArray(recent) ? recent.filter((item): item is string => typeof item === "string") : []);
        setFavoriteSlugs(Array.isArray(favorites) ? favorites.filter((item): item is string => typeof item === "string") : []);
      } catch { setRecentSlugs([]); setFavoriteSlugs([]); }
    };
    sync();
    window.addEventListener(FAVORITES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(FAVORITES_EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);

  const items = useMemo(() => {
    if (mode === "favorites") {
      return favoriteSlugs.map(slug => products.find(product => product.slug === slug)).filter((product): product is StoreProduct => !!product).slice(0, 4);
    }
    if (mode === "recent") {
      return recentSlugs
        .filter(slug => slug !== currentSlug)
        .map(slug => products.find(product => product.slug === slug))
        .filter((product): product is StoreProduct => !!product)
        .slice(0, 4);
    }
    const current = products.find(product => product.slug === currentSlug);
    if (!current) return [];
    const candidates = products.filter(product => product.slug !== currentSlug);
    return candidates
      .map(product => ({
        product,
        score:
          (product.category === current.category ? 5 : 0) +
          (product.isFeatured ? 2 : 0) +
          (product.tag.toLowerCase().includes("new") ? 1 : 0) +
          (product.price > 0 && current.price > 0
            ? Math.max(0, 2 - Math.abs(product.price - current.price) / Math.max(current.price, 1) * 2)
            : 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map(item => item.product);
  }, [mode, recentSlugs, favoriteSlugs, products, currentSlug]);

  if (!items.length) return null;

  const heading = mode === "recent" ? "Pick up where you left off" : mode === "favorites" ? "Your saved pieces" : "You may also like";
  const eyebrow = mode === "recent" ? "YOUR RECENT DISCOVERIES" : mode === "favorites" ? "KEPT CLOSE, FOR LATER" : "CONTINUE EXPLORING";
  const Icon = mode === "recent" ? Clock3 : mode === "favorites" ? Heart : Sparkles;

  return (
    <section className={`product-discovery-rail ${mode === "recent" ? "recent-discovery" : "related-discovery"}`}>
      <div className="section-heading">
        <div><p className="eyebrow">{eyebrow}</p><h2>{heading}</h2></div>
        <Link href="/catalog/" aria-label="Explore all JAM products">Explore <ArrowUpRight size={14}/></Link>
      </div>
      <div className="discovery-rail-track">
        {items.map(product => (
          <article className="discovery-product-card" key={product.slug}>
            <span className="discovery-product-index">{String(items.indexOf(product) + 1).padStart(2,"0")}</span>
            <Link href={`/item/?slug=${encodeURIComponent(product.slug)}`} className="discovery-product-image" aria-label={`View ${product.name}`}>
              {product.image ? <Image src={product.image} alt={product.name} fill sizes="(max-width:600px) 44vw,220px"/> : <span><Icon size={22}/></span>}
            </Link>
            <div className="discovery-product-meta">
              <div><Link href={`/item/?slug=${encodeURIComponent(product.slug)}`}>{product.name}</Link><small>{product.category}</small></div>
              <strong>{money(product.price)}</strong>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
