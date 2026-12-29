"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Lock, MapPin, PackageCheck, ShoppingBag } from "lucide-react";
import ScreenHeader from "@/components/screen-header";
import { money } from "@/lib/products";
import { useCatalogProducts } from "@/lib/catalog";
import AppNavigation from "@/components/app-navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Line = { slug: string; qty: number };
type CheckoutProduct = { slug: string; stockQuantity?: number; demoListing?: boolean };

function normalizeCheckoutLines(value: Line[], products: CheckoutProduct[]): Line[] {
  const merged = new Map<string, number>();
  for (const line of value) {
    if (!line || typeof line.slug !== "string" || !Number.isFinite(Number(line.qty))) continue;
    const product = products.find(item => item.slug === line.slug);
    if (!product || product.demoListing) continue;
    const stockLimit = Math.min(10, Math.max(0, Number(product.stockQuantity ?? 10)));
    if (stockLimit < 1) continue;
    const quantity = Math.floor(Number(line.qty));
    if (quantity < 1) continue;
    merged.set(line.slug, Math.min(stockLimit, (merged.get(line.slug) ?? 0) + quantity));
  }
  return Array.from(merged, ([slug, qty]) => ({ slug, qty }));
}

type SavedAddress = {
  id: string; label: string; recipient_name: string; phone: string;
  address_line1: string; address_line2: string | null; city: string;
  state: string; delivery_note: string | null; is_default: boolean;
};

export default function CheckoutPage() {
  const { products: catalogue, loading: catalogueLoading, error: catalogueError } = useCatalogProducts();
  const [lines, setLines] = useState<Line[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [note, setNote] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [review, setReview] = useState(false);
  const [deliveryPolicy, setDeliveryPolicy] = useState({ fee: 0, threshold: 0, processing: "" });
  const [bagNotice, setBagNotice] = useState("");

  useEffect(() => {
    let active = true;
    try { setLines(JSON.parse(localStorage.getItem("jam-bag") || "[]")); } catch { setLines([]); }

    async function loadCheckoutContext() {
      const supabase = getSupabaseBrowserClient();
      const [{ data: policy }, { data: session }] = await Promise.all([
        supabase.from("storefront_settings").select("setting_value").eq("setting_key", "delivery_policy").maybeSingle(),
        supabase.auth.getSession(),
      ]);
      if (!active) return;
      const value = policy?.setting_value as Record<string, unknown> | null;
      if (value) setDeliveryPolicy({
        fee: Number(value.fee_ngn) || 0,
        threshold: Number(value.free_threshold_ngn) || 0,
        processing: String(value.processing_days || ""),
      });
      const user = session.session?.user;
      if (!user) return;
      const { data, error } = await supabase
        .from("customer_addresses")
        .select("id,label,recipient_name,phone,address_line1,address_line2,city,state,delivery_note,is_default")
        .eq("customer_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (!active) return;
      const addresses = (data ?? []) as SavedAddress[];
      setSavedAddresses(addresses);
      const preferred = addresses.find(item => item.is_default);
      if (preferred) applySavedAddress(preferred);
    }

    loadCheckoutContext().catch(() => {
      // Checkout remains usable with manually entered delivery details.
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (catalogueLoading || catalogueError) return;
    const normalized = normalizeCheckoutLines(lines, catalogue);
    if (JSON.stringify(normalized) !== JSON.stringify(lines)) {
      setLines(normalized);
      setBagNotice("Your bag was refreshed against current catalogue availability. Unavailable items were removed and quantities were adjusted to available stock.");
      try { localStorage.setItem("jam-bag", JSON.stringify(normalized)); } catch {}
    }
  }, [catalogue, catalogueError, catalogueLoading, lines]);

  function applySavedAddress(item: SavedAddress) {
    setSelectedAddressId(item.id);
    setName(item.recipient_name);
    setPhone(item.phone);
    setAddress([item.address_line1, item.address_line2].filter(Boolean).join(", "));
    setCity(item.city);
    setState(item.state);
    setNote(item.delivery_note || "");
  }

  function handleAddressChoice(id: string) {
    setSelectedAddressId(id);
    const selected = savedAddresses.find(item => item.id === id);
    if (selected) applySavedAddress(selected);
  }

  const items = useMemo(
    () => lines.map(line => ({ line, product: catalogue.find(product => product.slug === line.slug) })).filter(item => item.product),
    [lines, catalogue],
  );
  const subtotal = items.reduce((sum, item) => sum + item.product!.price * item.line.qty, 0);
  const deliveryFee = deliveryPolicy.threshold > 0 && subtotal >= deliveryPolicy.threshold ? 0 : deliveryPolicy.fee;
  const total = subtotal + deliveryFee;
  const ready = !!(name.trim() && phone.replace(/[^0-9+]/g, "").length >= 8 && phone.replace(/[^0-9+]/g, "").length <= 18 && address.trim() && city.trim() && state.trim() && items.length);

  if (catalogueLoading && !catalogue.length) return (
    <main className="app-shell inner-screen checkout-screen">
      <ScreenHeader title="Checkout" />
      <section className="catalog-intro compact"><p className="eyebrow">JAM / SECURE CHECKOUT</p><h2>Almost yours.</h2></section>
      <AppNavigation />
    </main>
  );

  if (!items.length) return (
    <main className="app-shell inner-screen">
      <ScreenHeader title="Checkout" />
      <div className="empty-state">
        <div className="empty-icon"><ShoppingBag /></div>
        <h3>{catalogueError ? "The collection is temporarily unavailable." : "Your bag is empty."}</h3>
        <p>{catalogueError || "Add something to your bag before continuing."}</p>
        <Link href="/catalog/">Return to the collection <ArrowRight size={15} /></Link>
      </div>
      <AppNavigation />
    </main>
  );

  return (
    <main className="app-shell inner-screen checkout-screen">
      <div className="checkout-top">
        <Link href="/bag/" className="checkout-back"><ArrowLeft size={18} /></Link>
        <div><p className="eyebrow">JAM / SECURE CHECKOUT</p><h1>Almost yours.</h1></div>
        <span className="checkout-step">01 / 02</span>
      </div>
      <div className="checkout-progress"><i /></div>

      <section className="checkout-section">
        <div className="checkout-section-title">
          <span className="checkout-icon"><MapPin size={18} /></span>
          <div><h2>Delivery details</h2><p>Where should we bring your order?</p></div>
        </div>
        {savedAddresses.length > 0 && (
          <label className="delivery-form saved-address-choice">
            Use a saved address
            <select value={selectedAddressId} onChange={event => handleAddressChoice(event.target.value)}>
              <option value="">Enter a different address</option>
              {savedAddresses.map(item => (
                <option value={item.id} key={item.id}>{item.label} · {item.address_line1}, {item.city}</option>
              ))}
            </select>
          </label>
        )}
        <form className="delivery-form" onSubmit={event => { event.preventDefault(); if (ready) setReview(true); }}>
          <label>Full name<input value={name} onChange={event => setName(event.target.value)} autoComplete="name" placeholder="Name for delivery" required /></label>
          <label>Phone number<input value={phone} onChange={event => setPhone(event.target.value)} autoComplete="tel" inputMode="tel" placeholder="+234 800 000 0000" required /></label>
          <label>Street address<textarea value={address} onChange={event => { setAddress(event.target.value); setSelectedAddressId(""); }} autoComplete="street-address" placeholder="House number, street and area" rows={3} required /></label>
          <div className="checkout-two-col">
            <label>City<input value={city} onChange={event => { setCity(event.target.value); setSelectedAddressId(""); }} autoComplete="address-level2" placeholder="e.g. Lagos" required /></label>
            <label>State<input value={state} onChange={event => { setState(event.target.value); setSelectedAddressId(""); }} autoComplete="address-level1" placeholder="e.g. Lagos" required /></label>
          </div>
          <label>Country<input value="Nigeria" readOnly /></label>
          <label>Delivery note <span className="optional">OPTIONAL</span><textarea value={note} onChange={event => setNote(event.target.value)} placeholder="Any helpful directions?" rows={2} /></label>
          <button className="checkout-button" type="submit" disabled={!ready}>Review order details <ArrowRight size={17} /></button>
        </form>
        <p className="checkout-address-manage"><Link href="/addresses/">Manage your saved delivery addresses</Link></p>
      </section>

      <section className="checkout-summary">
        <div className="checkout-summary-heading">
          <div><p className="eyebrow">YOUR SELECTION</p><h2>Order summary</h2></div>
          <span>{items.length} item{items.length === 1 ? "" : "s"}</span>
        </div>
        {items.map(({ line, product }) => (
          <div className="checkout-item" key={line.slug}>
            <Image src={product!.image} alt={product!.name} width={58} height={66} />
            <div><strong>{product!.name}</strong><small>{product!.type} · Qty {line.qty}</small></div>
            <b>{money(product!.price * line.qty)}</b>
          </div>
        ))}
        <div className="checkout-subtotal"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
        <div className="checkout-subtotal"><span>Delivery {deliveryPolicy.processing ? "· " + deliveryPolicy.processing : ""}</span><strong>{deliveryFee === 0 ? "Calculated at confirmation" : money(deliveryFee)}</strong></div>
        <div className="checkout-subtotal checkout-total"><span>Estimated total</span><strong>{money(total)}</strong></div>
        <p className="checkout-disclaimer"><Lock size={13} /> Your details are only used to prepare this order. Delivery and payment are confirmed before an order is placed. Your current estimated total is {money(total)}.</p>
      </section>

      {review && (
        <div className="review-overlay" role="dialog" aria-modal="true" aria-labelledby="review-title">
          <div className="review-card">
            <span className="review-mark"><PackageCheck size={24} /></span>
            <p className="eyebrow">DELIVERY DETAILS SAVED IN THIS SESSION</p>
            <h2 id="review-title">One last check.</h2>
            <p>We have your delivery information ready for review. JAM checkout and payment processing are not yet connected, so no order or charge has been placed.</p>
            <div className="review-address"><strong>{name}</strong><span>{phone}</span><span>{address}, {city}, {state}, Nigeria</span>{note && <span>Note: {note}</span>}</div>
            <button className="checkout-button" onClick={() => setReview(false)}>Back to details</button>
          </div>
        </div>
      )}
      <AppNavigation />
    </main>
  );
}
