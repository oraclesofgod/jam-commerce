"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Package, ShoppingBag, Truck, Clock, ChevronDown, ChevronUp } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { readCustomerIdentity } from "@/lib/customer-identity";
import { readCustomerDataCache, writeCustomerDataCache } from "@/lib/customer-data-cache";
import { money } from "@/lib/products";
import ScreenHeader from "@/components/screen-header";
import AppNavigation from "@/components/app-navigation";

type OrderItem = {
  id: string;
  product_name: string;
  sku: string | null;
  quantity: number;
  unit_price_kobo: number;
  line_total_kobo: number;
};
type Order = {
  id: string;
  order_number: string;
  total_kobo: number;
  status: string;
  payment_status: string;
  placed_at: string;
  estimated_delivery_at: string | null;
  tracking_carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  order_items: OrderItem[];
};
type Event = {
  id: string;
  status: string;
  title: string;
  message: string | null;
  location: string | null;
  created_at: string;
};

export default function OrdersPage() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [error, setError] = useState("");
  const requestSequence = useRef(0);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    let orderRequest = 0;
    const db = getSupabaseBrowserClient();
    userIdRef.current = readCustomerIdentity()?.userId ?? null;

    async function loadOrders(current: User | null) {
      const sequence = ++orderRequest;
      const previousUserId = userIdRef.current;
      setUser(current);
      setError("");
      setTimelineLoading(false);
      requestSequence.current += 1;
      if (!current) {
        userIdRef.current = null;
        setOrders([]);
        setSelected(null);
        setEvents([]);
        if (alive) setLoading(false);
        return;
      }
      if (previousUserId && previousUserId !== current.id) {
        setOrders([]);
        setSelected(null);
        setEvents([]);
      }
      userIdRef.current = current.id;
      try {
        const cached = await readCustomerDataCache<Order[]>(current.id, "orders");
        if (alive && sequence === orderRequest && cached) {
          setOrders(cached);
          setLoading(false);
        } else if (alive && sequence === orderRequest && !cached && previousUserId !== current.id) {
          setLoading(true);
        }
        const { data, error: ordersError } = await db
          .from("orders")
          .select("id,order_number,total_kobo,status,payment_status,placed_at,estimated_delivery_at,tracking_carrier,tracking_number,tracking_url,order_items(id,product_name,sku,quantity,unit_price_kobo,line_total_kobo)")
          .eq("customer_id", current.id)
          .order("placed_at", { ascending: false });
        if (ordersError) throw ordersError;
        const fresh = (data ?? []) as Order[];
        if (alive && sequence === orderRequest) {
          setOrders(fresh);
          void writeCustomerDataCache(current.id, "orders", fresh);
        }
      } catch (cause) {
        if (alive && sequence === orderRequest) {
          setError(cause instanceof Error ? cause.message : "We couldn't load your orders.");
        }
      } finally {
        if (alive && sequence === orderRequest) setLoading(false);
      }
    }

    const { data: authListener } = db.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      Promise.resolve().then(() => {
        if (alive) void loadOrders(session?.user ?? null);
      });
    });
    void db.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) throw sessionError;
      if (alive) void loadOrders(data.session?.user ?? null);
    }).catch((cause: unknown) => {
      if (alive) {
        setError(cause instanceof Error ? cause.message : "We couldn't verify your account session.");
        setLoading(false);
      }
    });
    return () => {
      alive = false;
      orderRequest += 1;
      requestSequence.current += 1;
      authListener.subscription.unsubscribe();
    };
  }, []);

  async function toggle(order: Order) {
    const sequence = ++requestSequence.current;
    if (selected === order.id) {
      setSelected(null);
      setEvents([]);
      setTimelineLoading(false);
      return;
    }

    setSelected(order.id);
    setEvents([]);
    setTimelineLoading(true);
    setError("");
    try {
      const db = getSupabaseBrowserClient();
      if (user) {
        const cachedEvents = await readCustomerDataCache<Event[]>(user.id, "order-events:" + order.id);
        if (sequence === requestSequence.current && cachedEvents) { setEvents(cachedEvents); setTimelineLoading(false); }
      }
      const { data, error: eventError } = await db
        .from("order_status_events")
        .select("id,status,title,message,location,created_at")
        .eq("order_id", order.id)
        .eq("visible_to_customer", true)
        .order("created_at", { ascending: false });
      if (eventError) throw eventError;
      if (sequence === requestSequence.current) { const freshEvents = (data ?? []) as Event[]; setEvents(freshEvents); if (user) void writeCustomerDataCache(user.id, "order-events:" + order.id, freshEvents); }
    } catch (cause) {
      if (sequence === requestSequence.current) {
        setError(cause instanceof Error ? cause.message : "Unable to load the latest order progress.");
      }
    } finally {
      if (sequence === requestSequence.current) setTimelineLoading(false);
    }
  }

  return (
    <main className="app-shell inner-screen orders-screen">
      <ScreenHeader title="My orders" back backHref="/profile/" />
      <section className="catalog-intro compact">
        <p className="eyebrow">YOUR JAM PURCHASES</p>
        <h2>A little history<br /><em>of good choices.</em></h2>
        <p>Every order, together in one place.</p>
      </section>

      {loading ? (
        <div className="customer-empty customer-session-restoring" role="status">
          <span><ShoppingBag size={23} /></span>
          <h3>Restoring your account…</h3>
          <p>{readCustomerIdentity() ? "Checking your saved JAM session and loading your purchases." : "Checking your JAM account session."}</p>
        </div>
      ) : !user ? (
        <div className="customer-empty">
          <span><ShoppingBag size={23} /></span>
          <h3>Your orders live here.</h3>
          <p>Sign in to see purchases connected to your JAM account.</p>
          <Link href="/account/">Sign in <ArrowUpRight size={15} /></Link>
        </div>
      ) : error && !orders.length ? (
        <p className="account-feedback error" role="alert">{error}</p>
      ) : orders.length === 0 ? (
        <div className="customer-empty">
          <span><Package size={23} /></span>
          <p className="eyebrow">A FRESH START</p>
          <h3>No orders just yet.</h3>
          <p>Your purchases will appear here as soon as you place your first JAM order.</p>
          <Link href="/catalog/">Explore the collection <ArrowUpRight size={15} /></Link>
        </div>
      ) : (
        <section className="orders-list" aria-label="Your orders">
          {orders.map(order => (
            <article className="order-card customer-order-track" key={order.id}>
              <button type="button" className="customer-order-toggle" onClick={() => void toggle(order)} aria-expanded={selected === order.id}>
                <span>
                  <span className="eyebrow">ORDER {order.order_number}</span>
                  <strong>{money(Number(order.total_kobo) / 100)}</strong>
                  <small>{new Date(order.placed_at).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}</small>
                </span>
                <span className="customer-order-status">
                  <em className={"order-status status-" + order.status}>{order.status.replaceAll("_", " ")}</em>
                  {selected === order.id ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                </span>
              </button>
              <p>Payment: {order.payment_status}</p>

              {selected === order.id && (
                <div className="customer-order-progress">
                  <h4>Items in this order</h4>
                  {order.order_items?.length ? order.order_items.map(item => (
                    <div className="customer-order-event" key={item.id}>
                      <i />
                      <div>
                        <strong>{item.product_name}</strong>
                        <small>{item.sku ? item.sku + " · " : ""}Qty {item.quantity} · {money(Number(item.unit_price_kobo) / 100)} each</small>
                        <p>{money(Number(item.line_total_kobo) / 100)}</p>
                      </div>
                    </div>
                  )) : <small>Item details are not available for this order.</small>}

                  {order.estimated_delivery_at && (
                    <div className="customer-eta"><Clock size={15} /> Expected delivery: <strong>{new Date(order.estimated_delivery_at + "T12:00:00").toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}</strong></div>
                  )}
                  {order.tracking_carrier && <p><Truck size={14} /> {order.tracking_carrier} {order.tracking_number || ""}</p>}
                  {order.tracking_url && <a href={order.tracking_url} target="_blank" rel="noreferrer">Open carrier tracking <ArrowUpRight size={13} /></a>}
                  <h4>Order progress</h4>
                  {timelineLoading ? <small>Loading updates…</small> : events.length ? events.map(event => (
                    <div className="customer-order-event" key={event.id}>
                      <i />
                      <div>
                        <strong>{event.title}</strong>
                        <small>{new Date(event.created_at).toLocaleString("en-NG")}{event.location ? " · " + event.location : ""}</small>
                        {event.message && <p>{event.message}</p>}
                      </div>
                    </div>
                  )) : <small>JAM has not published a progress update yet. Your order status will appear here.</small>}
                </div>
              )}
            </article>
          ))}
        </section>
      )}
      {error && orders.length > 0 && <p className="account-feedback error" role="alert">{error}</p>}
      <AppNavigation />
    </main>
  );
}
