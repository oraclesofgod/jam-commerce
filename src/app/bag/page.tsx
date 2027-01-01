"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";
import ProductDiscoveryRail from "@/components/product-discovery-rail";
import { money } from "@/lib/products";
import { useCatalogProducts } from "@/lib/catalog";

type Line = { slug: string; qty: number };
type BagProduct = { slug: string; stockQuantity?: number; demoListing?: boolean };

function normalizeBag(value: unknown, products: BagProduct[]): Line[] {
  if (!Array.isArray(value)) return [];
  const merged = new Map<string, number>();
  for (const item of value) {
    if (!item || typeof item.slug !== "string") continue;
    const product = products.find((entry) => entry.slug === item.slug);
    if (!product || product.demoListing) continue;
    const limit = Math.min(10, Math.max(0, Number(product.stockQuantity ?? 10)));
    const qty = Number(item.qty);
    if (!Number.isFinite(qty) || qty < 1 || limit < 1) continue;
    merged.set(item.slug, Math.min(limit, (merged.get(item.slug) ?? 0) + Math.floor(qty)));
  }
  return Array.from(merged, ([slug, qty]) => ({ slug, qty }));
}

export default function BagPage() {
  const { products, loading } = useCatalogProducts();
  const [lines, setLines] = useState<Line[]>([]);
  const [notice, setNotice] = useState("");

  useLayoutEffect(() => {
    if (loading) return;
    try {
      const normalized = normalizeBag(JSON.parse(localStorage.getItem("jam-bag") || "[]"), products);
      setLines(normalized);
      localStorage.setItem("jam-bag", JSON.stringify(normalized));
    } catch {
      setLines([]);
      try { localStorage.setItem("jam-bag", "[]"); } catch {}
    }
  }, [products, loading]);

  const items = useMemo(() => lines.map((line) => ({
    line,
    product: products.find((product) => product.slug === line.slug),
  })).filter((entry): entry is { line: Line; product: NonNullable<typeof entry.product> } => !!entry.product), [lines, products]);

  const totalQuantity = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = items.reduce((sum, { line, product }) => sum + product.price * line.qty, 0);

  function save(next: Line[]) {
    const normalized = normalizeBag(next, products);
    setLines(normalized);
    setNotice("Your bag has been updated.");
    try { localStorage.setItem("jam-bag", JSON.stringify(normalized)); } catch {}
  }

  function changeQuantity(slug: string, delta: number) {
    save(lines.map((line) => {
      if (line.slug !== slug) return line;
      const product = products.find((entry) => entry.slug === slug);
      const limit = Math.min(10, Math.max(0, Number(product?.stockQuantity ?? 10)));
      return { ...line, qty: Math.max(1, Math.min(limit, line.qty + delta)) };
    }));
  }

  return (
    <main className="app-shell inner-screen jam-bag-screen">
      <ScreenHeader title="Your bag" />
      <div className="jam-bag-heading">
        <div>
          <p className="eyebrow">THE PIECES YOU CHOSE</p>
          <h1>Your bag<span>.</span></h1>
          <p>{loading ? "Gathering your selection…" : totalQuantity ? `${totalQuantity} carefully chosen ${totalQuantity === 1 ? "piece" : "pieces"}` : "A little space for something lovely."}</p>
        </div>
        <div className="jam-bag-mark"><ShoppingBag size={24} strokeWidth={1.35} /><span>{totalQuantity}</span></div>
      </div>

      {notice && <p className="jam-bag-notice" role="status">{notice}</p>}

      {items.length > 0 ? (
        <div className="jam-bag-layout">
          <section className="jam-bag-items" aria-label="Items in your bag">
            {items.map(({ line, product }, index) => (
              <article className="jam-bag-item" key={line.slug}>
                <Link href={`/item/?slug=${encodeURIComponent(product.slug)}`} className="jam-bag-image">
                  <Image src={product.image} alt={product.name} width={148} height={176} sizes="(max-width:600px) 112px, 148px" />
                </Link>
                <div className="jam-bag-item-copy">
                  <div className="jam-bag-item-top">
                    <div><span className="jam-bag-index">0{index + 1} / JAM EDIT</span><Link href={`/item/?slug=${encodeURIComponent(product.slug)}`}>{product.name}</Link><small>{product.type}</small></div>
                    <button type="button" className="jam-bag-remove" onClick={() => save(lines.filter((entry) => entry.slug !== line.slug))} aria-label={`Remove ${product.name} from bag`}><Trash2 size={16} /></button>
                  </div>
                  <div className="jam-bag-item-bottom">
                    <div className="jam-bag-quantity" aria-label={`Quantity for ${product.name}`}>
                      <button type="button" onClick={() => changeQuantity(line.slug, -1)} disabled={line.qty <= 1} aria-label="Decrease quantity"><Minus size={13} /></button>
                      <span>{line.qty}</span>
                      <button type="button" onClick={() => changeQuantity(line.slug, 1)} disabled={line.qty >= Math.min(10, Math.max(0, Number(product.stockQuantity ?? 10)))} aria-label="Increase quantity"><Plus size={13} /></button>
                    </div>
                    <strong>{money(product.price * line.qty)}</strong>
                  </div>
                </div>
              </article>
            ))}
            <Link href="/catalog/" className="jam-bag-continue"><ArrowLeft size={15} /> Continue exploring the collection</Link>
          </section>

          <aside className="jam-bag-summary">
            <p className="eyebrow">YOUR ORDER, SO FAR</p>
            <h2>A considered<br /><em>selection.</em></h2>
            <div className="jam-bag-summary-row"><span>Items ({totalQuantity})</span><strong>{money(subtotal)}</strong></div>
            <div className="jam-bag-summary-row"><span>Delivery</span><span>Calculated next</span></div>
            <div className="jam-bag-summary-total"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            <p className="jam-bag-summary-note">Delivery options and final costs are shown before an order is confirmed.</p>
            <Link href="/checkout/" className="jam-bag-checkout">Continue to checkout <ArrowRight size={17} /></Link>
            <div className="jam-bag-assurance"><ShieldCheck size={17} /><span>Thoughtful service, with your details handled carefully.</span></div>
            <div className="jam-bag-assurance"><Truck size={17} /><span>Delivery details confirmed at checkout.</span></div>
          </aside>
        </div>
      ) : loading ? (
        <div className="jam-bag-loading" aria-label="Loading your bag"><span /><span /><span /></div>
      ) : (
        <section className="jam-bag-empty">
          <div className="jam-bag-empty-art"><ShoppingBag size={36} strokeWidth={1.1} /></div>
          <p className="eyebrow">NOTHING HERE, FOR NOW</p>
          <h2>Your next favourite<br /><em>is waiting to be found.</em></h2>
          <p>Explore the JAM collection and add the pieces that feel just right.</p>
          <Link href="/catalog/" className="jam-bag-checkout">Explore the collection <ArrowRight size={17} /></Link>
        </section>
      )}

      {!loading && items.length > 0 && <div className="jam-bag-recommendations"><ProductDiscoveryRail mode="favorites" /></div>}
      <AppNavigation />
    </main>
  );
}
