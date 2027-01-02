"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { Heart, ArrowUpRight } from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";
import { money } from "@/lib/products";
import { useCatalogProducts } from "@/lib/catalog";
import { saveFavorites } from "@/components/product-discovery-rail";

export default function FavoritesPage() {
  const { products, loading } = useCatalogProducts();
  const [saved, setSaved] = useState<string[]>([]);

  useLayoutEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem("jam-favorites") || "[]");
      setSaved(Array.isArray(stored) ? stored.filter((value): value is string => typeof value === "string") : []);
    } catch {
      setSaved([]);
    }
  }, []);

  function remove(slug: string) {
    const next = saved.filter((item) => item !== slug);
    setSaved(next);
    saveFavorites(next);
  }

  const items = products.filter((product) => saved.includes(product.slug));

  return (
    <main className="app-shell inner-screen jam-favorites-screen">
      <ScreenHeader title="Your favourites" back backHref="/profile/" />
      <div className="catalog-intro compact">
        <p className="eyebrow">SAVED FOR LATER</p>
        <h2>Pieces worth<br /><em>coming back to.</em></h2>
      </div>

      {items.length > 0 ? (
        <div className="product-grid">
          {items.map((product) => (
            <article className="product-card" key={product.slug}>
              <Link href={`/item/?slug=${encodeURIComponent(product.slug)}`} className="product-photo">
                <Image src={product.image} alt={product.name} fill sizes="44vw" />
              </Link>
              <button className="favorite saved" onClick={() => remove(product.slug)} aria-label={`Remove ${product.name} from favourites`}>
                <Heart size={19} fill="currentColor" />
              </button>
              <div className="product-meta">
                <div>
                  <Link href={`/item/?slug=${encodeURIComponent(product.slug)}`} className="product-name">{product.name}</Link>
                  <p>{product.type}</p>
                </div>
                <strong>{money(product.price)}</strong>
              </div>
            </article>
          ))}
        </div>
      ) : loading ? null : (
        <div className="empty-state">
          <div className="empty-icon"><Heart /></div>
          <h3>Your edit starts here.</h3>
          <p>Tap the heart on anything you love and it will be waiting here.</p>
          <Link href="/catalog/">Explore the collection <ArrowUpRight size={15} /></Link>
        </div>
      )}
      <AppNavigation />
    </main>
  );
}
