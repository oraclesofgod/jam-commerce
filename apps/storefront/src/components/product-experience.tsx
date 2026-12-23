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
  const [imageIndex, setImageIndex] = useState(0);
  const [saved, setSaved] = useState(false);
  const selectedVariant = availableVariants.find(variant => variant.id === variantId) ?? availableVariants[0];
  const selectedImage = product?.images[imageIndex];

  return (
    <main className="product-experience">
      <SiteHeader />
      <div className="product-breadcrumb">
        <a href={`${base}/`}>Home</a><span>/</span>
        <a href={`${base}/${product?.category.includes("fragrance") || product?.category === "body-mist" ? "fragrance" : product?.category === "beauty" ? "beauty" : "accessories"}/`}>Shop</a><span>/</span>
        <span>{product?.name || "Product details"}</span>
      </div>

      {!product || !selectedVariant ? (
        <section className="product-unavailable product-unavailable-reference">
          <p className="shop-overline">THE JAM CATALOGUE · PRODUCT DETAILS</p>
          <h1>This piece is <em>not available just yet.</em></h1>
          <p>We publish products only when their details, pricing and availability have been verified. Browse the collections while we prepare the catalogue.</p>
          <a className="product-back-link" href={`${base}/fragrance/`}>Explore the collections <span>↗</span></a>
        </section>
      ) : (
        <>
          <section className="product-detail-reference">
            <div className="product-gallery-reference">
              <div className="product-gallery-main">
                <div className="product-gallery-controls"><a href={`${base}/${product.category.includes("fragrance") || product.category === "body-mist" ? "fragrance" : product.category === "beauty" ? "beauty" : "accessories"}/`} aria-label="Back to collection">‹</a><button type="button" onClick={() => setSaved(value => !value)} aria-label={saved ? "Remove from saved items" : "Save item"} aria-pressed={saved}>{saved ? "♥" : "♡"}</button></div>
                {selectedImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={selectedImage.src} alt={selectedImage.alt || product.name} />
                ) : (
                  <div className="product-image-pending"><span>JAM</span><small>PRODUCT PHOTOGRAPHY</small></div>
                )}
                <div className="product-image-pagination" aria-label="Product image pagination">{product.images.map((image,index)=><button type="button" key={image.src} onClick={()=>setImageIndex(index)} className={index===imageIndex?"is-active":""} aria-label={`View image ${index+1}`} aria-current={index===imageIndex?"true":undefined}/>)}</div>
              </div>
              {product.images.length > 1 && (
                <div className="product-thumbnails-reference" aria-label="Product images">
                  {product.images.map((image, index) => (
                    <button type="button" key={image.src} className={index === imageIndex ? "is-active" : ""} onClick={() => setImageIndex(index)} aria-label={`View image ${index + 1}`} aria-pressed={index === imageIndex}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.src} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="product-information">
              <div className="product-reference-tags"><span>{product.brand}</span><span>{product.category.replaceAll("-", " ")}</span></div>
              <div className="product-title-price"><h1>{product.name}</h1><p className="product-reference-price">{formatNaira(selectedVariant.priceKobo)}</p></div>
              <div className="product-reference-rule" />
              <p className="product-reference-description">{product.description}</p>

              {availableVariants.length > 1 && (
                <fieldset className="product-options">
                  <legend>Choose an option</legend>
                  <div>{availableVariants.map(variant => (
                    <button type="button" key={variant.id} className={selectedVariant.id === variant.id ? "is-selected" : ""} onClick={() => setVariantId(variant.id)} aria-pressed={selectedVariant.id === variant.id}>{variant.label}</button>
                  ))}</div>
                </fieldset>
              )}

              <p className="product-availability"><span /> {getAvailableStock(selectedVariant)} available</p>
              <div className="product-purchase-desktop"><AddToBagButton productId={product.id} variantId={selectedVariant.id} /></div>
              <div className="product-information-note">
                <span>01</span><p>Product details and availability are shown as confirmed in the JAM catalogue.</p>
              </div>
              <a className="product-continue-link" href={`${base}/our-story/`}>Discover the JAM story <span>↗</span></a>
            </div>
          </section>
          <div className="product-mobile-purchase">
            <div className="product-mobile-option">
              {availableVariants.length > 1 ? (
                <select aria-label="Choose product option" value={selectedVariant.id} onChange={event => setVariantId(event.target.value)}>
                  {availableVariants.map(variant => <option value={variant.id} key={variant.id}>{variant.label}</option>)}
                </select>
              ) : <span>{selectedVariant.label}</span>}
            </div>
            <AddToBagButton productId={product.id} variantId={selectedVariant.id} />
          </div>
        </>
      )}

      <footer className="shop-footer product-reference-footer">
        <a className="shop-footer-wordmark" href={`${base}/`}>JAM<span>.</span></a>
        <p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p>
        <a href={`${base}/our-story/`}>OUR STORY ↗</a>
      </footer>
    </main>
  );
}
