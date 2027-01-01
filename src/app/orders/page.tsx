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
  const requestSequence = useRef(0);\n  const userIdRef = useRef<string | null>(null);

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
        } else if (alive && sequence === orderRequest && !cached) {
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

