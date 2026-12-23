"use client";

import { useMemo, useState } from "react";
import { catalogProducts, formatNaira, getAvailableStock } from "@/lib/catalog";
import { AddToBagButton } from "@/components/add-to-bag-button";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function SearchExperience() {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!normalizedQuery) return [];
    return catalogProducts.filter(product =>
      product.status === "active" &&
      (product.name.toLowerCase().includes(normalizedQuery) ||
        product.brand.toLowerCase().includes(normalizedQuery) ||
        product.category.replaceAll("-", " ").includes(normalizedQuery) ||
        product.tags.some(tag => tag.toLowerCase().includes(normalizedQuery))) &&
      product.variants.some(variant => getAvailableStock(variant) > 0)
    );
  }, [normalizedQuery]);

  return (
    <section className="search-experience-reference" aria-label="Search the JAM catalogue">
      <label htmlFor="jam-search" className="search-reference-label">SEARCH THE CATALOGUE</label>
      <div className="search-reference-field">
        <span aria-hidden="true">⌕</span>
        <input id="jam-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try a fragrance, brand or category…" autoComplete="off" />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search">×</button>}
      </div>
      <div className="search-reference-status" aria-live="polite">
        {!normalizedQuery ? "Start with a product name, brand or category." : `${results.length} ${results.length === 1 ? "verified result" : "verified results"}`}
      </div>

      {!normalizedQuery ? (
        <div className="search-reference-suggestions">
          <span>EXPLORE</span>
          {["Fragrance", "Accessories", "Beauty", "Gifting"].map(category => (
            <a href={`${base}/${category === "Fragrance" ? "fragrance" : category === "Accessories" ? "accessories" : category.toLowerCase()}/`} key={category}>{category}<span>↗</span></a>
          ))}
        </div>
      ) : results.length ? (
        <div className="jam-product-grid search-reference-results">
          {results.map(product => {
            const variant = product.variants.find(candidate => getAvailableStock(candidate) > 0);
            const image = product.images[0];
            if (!variant) return null;
            return (
              <article className="jam-product-card" key={product.id}>
                <a className="jam-product-card-link" href={`${base}/product/?slug=${encodeURIComponent(product.slug)}`}>
                  <div className="jam-product-card-image" role={image ? "img" : undefined} aria-label={image?.alt} style={image ? { backgroundImage: `url("${image.src}")` } : undefined}>
                    {!image && <span>IMAGE TO BE ADDED</span>}
                    {product.featured && <span className="product-tag">THE JAM EDIT</span>}
                  </div>
                  <div className="jam-product-card-meta"><span>{product.brand}</span><span>{product.category.replaceAll("-", " ")}</span></div>
                  <h3>{product.name}</h3><p>{formatNaira(variant.priceKobo)}</p>
                </a>
                <AddToBagButton productId={product.id} variantId={variant.id} />
              </article>
            );
          })}
        </div>
      ) : (
        <div className="search-reference-empty">
          <span className="search-reference-empty-mark">J<span>.</span></span>
          <div><p className="shop-overline">NO MATCHES FOUND</p><h2>{catalogProducts.length ? "Nothing under that name, yet." : "Our catalogue is being prepared."}</h2><p>{catalogProducts.length ? "Try a different spelling, product name, brand or category." : "Verified products will appear here as the JAM catalogue is released."}</p></div>
        </div>
      )}
    </section>
  );
}
