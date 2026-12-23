"use client";

import { SiteHeader } from "@/components/site-header";
import { useBag } from "@/components/bag-provider";
import { catalogProducts, formatNaira, getAvailableStock } from "@/lib/catalog";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function BagPage() {
  const { lines, hydrated, setQuantity, remove, clear } = useBag();
  const items = lines.flatMap(line => {
    const product = catalogProducts.find(item => item.id === line.productId && item.status === "active");
    const variant = product?.variants.find(item => item.id === line.variantId);
    if (!product || !variant || getAvailableStock(variant) < 1) return [];
    const available = getAvailableStock(variant);
    return [{ line: { ...line, quantity: Math.min(line.quantity, available) }, product, variant, available }];
  });
  const subtotal = items.reduce((sum, item) => sum + item.variant.priceKobo * item.line.quantity, 0);

  return (
    <main className="bag-experience">
      <SiteHeader />
      <div className="bag-breadcrumb"><a href={`${base}/`}>Home</a><span>/</span><span>Your bag</span></div>
      <section className="bag-page-reference">
        <p className="shop-overline">YOUR JAM SELECTION · SHOPPING BAG</p>
        <h1>Your bag, <em>your edit.</em></h1>
        <p className="bag-page-intro">A considered selection, saved for when you are ready.</p>
        {!hydrated ? (
          <p className="bag-status" role="status">Loading your saved selection…</p>
        ) : items.length === 0 ? (
          <div className="bag-empty bag-empty-reference">
            <span className="catalogue-empty-mark">J.</span>
            <div>
              <p className="eyebrow">NOTHING HERE JUST YET</p>
              <h2>Your bag is waiting for something special.</h2>
              <p>When verified products are available, you can add them here and your selection will stay saved on this device.</p>
              <a className="button-primary" href={`${base}/fragrance/`}>Explore fragrance <span>↗</span></a>
            </div>
          </div>
        ) : (
          <div className="bag-layout">
            <div className="bag-lines">
              {items.map(({ line, product, variant, available }) => (
                <article className="bag-line" key={`${line.productId}-${line.variantId}`}>
                  <div className="bag-line-image" style={product.images[0] ? { backgroundImage: `url("${product.images[0].src}")` } : undefined}>
                    {!product.images[0] && <span>JAM</span>}
                  </div>
                  <div className="bag-line-info">
                    <p className="eyebrow">{product.brand}</p>
                    <h2>{product.name}</h2>
                    <p className="bag-line-variant">{variant.label}</p>
                    <strong>{formatNaira(variant.priceKobo)}</strong>
                    <div className="bag-line-controls">
                      <div className="quantity-control" aria-label={`Quantity for ${product.name}`}>
                        <button type="button" onClick={() => setQuantity(product.id, variant.id, line.quantity - 1)} aria-label="Decrease quantity">−</button>
                        <span aria-live="polite">{line.quantity}</span>
                        <button type="button" onClick={() => setQuantity(product.id, variant.id, Math.min(available, line.quantity + 1))} disabled={line.quantity >= available} aria-label="Increase quantity">+</button>
                      </div>
                      <button className="bag-remove" type="button" onClick={() => remove(product.id, variant.id)}>REMOVE</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <aside className="bag-summary">
              <p className="eyebrow">ORDER SUMMARY</p>
              <div><span>Subtotal</span><strong>{formatNaira(subtotal)}</strong></div>
              <p>Delivery is calculated at checkout. Checkout will be enabled after payment and fulfilment integrations are configured.</p>
              <button type="button" className="button-primary bag-checkout-disabled" disabled>CHECKOUT COMING SOON</button>
              <button type="button" className="bag-clear" onClick={clear}>CLEAR BAG</button>
            </aside>
          </div>
        )}
      </section>
      <footer className="shop-footer">
        <a className="shop-footer-wordmark" href={`${base}/`}>JAM<span>.</span></a>
        <p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p>
        <a href={`${base}/our-story/`}>OUR STORY ↗</a>
      </footer>
    </main>
  );
}
