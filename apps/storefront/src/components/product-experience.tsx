"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { AddToBagButton } from "@/components/add-to-bag-button";
import { catalogProducts, formatNaira, getAvailableStock } from "@/lib/catalog";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function ProductExperience() {
  const params = useSearchParams();
  const slug = params.get("slug") || "";
  const product = useMemo(() => catalogProducts.find(item => item.slug === slug && item.status === "active"), [slug]);
  const availableVariants = product?.variants.filter(variant => getAvailableStock(variant) > 0) ?? [];
  const [variantId, setVariantId] = useState("");
  const selectedVariant = availableVariants.find(variant => variant.id === variantId) ?? availableVariants[0];
  const [imageIndex, setImageIndex] = useState(0);

  return (
    <main>
      <SiteHeader />
      <section className="product-detail">
        <a className="section-back" href={`${base}/`}>← BACK TO JAM</a>
        {!product || !selectedVariant ? (
          <div className="product-unavailable">
            <p className="eyebrow">THE JAM CATALOGUE</p>
            <h1>This piece is <em>not available yet.</em></h1>
            <p>We only display verified products with confirmed details and availability. Explore the collections while we prepare the catalogue.</p>
            <a className="button-primary" href={`${base}/fragrance/`}>Explore collections <span>↗</span></a>
          </div>
        ) : (
          <div className="product-detail-grid">
            <div className="product-gallery">
              <div className="product-detail-image" style={product.images[imageIndex] ? { backgroundImage: `url("${product.images[imageIndex].src}")` } : undefined}>
                {!product.images[imageIndex] && <span>PRODUCT IMAGE TO BE ADDED</span>}
              </div>
              {product.images.length > 1 && (
                <div className="product-thumbnails">
                  {product.images.map((image, index) => (
                    <button type="button" key={image.src} className={index === imageIndex ? "product-thumbnail is-active" : "product-thumbnail"} onClick={() => setImageIndex(index)} aria-label={`View product image ${index + 1}`}>
                      <span style={{ backgroundImage: `url("${image.src}")` }} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="product-detail-copy">
              <p className="eyebrow">{product.brand} · {product.category.replaceAll("-", " ")}</p>
              <h1>{product.name}</h1>
              <p className="product-detail-price">{formatNaira(selectedVariant.priceKobo)}</p>
              <p className="product-detail-description">{product.description}</p>
              {availableVariants.length > 1 && (
                <div className="product-variant-picker">
                  <p className="eyebrow">SELECT AN OPTION</p>
                  <div>{availableVariants.map(variant => (
                    <button type="button" key={variant.id} className={(selectedVariant.id === variant.id ? "is-selected " : "") + "product-variant-option"} onClick={() => setVariantId(variant.id)}>
                      {variant.label}
                    </button>
                  ))}</div>
                </div>
              )}
              <p className="product-stock">IN STOCK · {getAvailableStock(selectedVariant)} AVAILABLE</p>
              <AddToBagButton productId={product.id} variantId={selectedVariant.id} />
              <p className="product-detail-note">Every listing is published with verified product information and current availability.</p>
            </div>
          </div>
        )}
      </section>
      <footer className="site-footer">
        <a className="footer-brand" href={`${base}/`}>JAM<span>.</span></a>
        <p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p>
        <a href={`${base}/our-story/`}>OUR STORY ↗</a>
        <p>AN EXPRESSION OF EVERYDAY LUXURY.</p>
      </footer>
    </main>
  );
}
