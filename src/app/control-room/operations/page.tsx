"use client";

import {useCallback,useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {AlertTriangle,ArrowUpRight,Boxes,ClipboardList,RefreshCw,Truck} from "lucide-react";
import ControlRoomFrame from "@/components/control-room-frame";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

type Order={id:string;order_number:string;customer_name:string;status:string;estimated_delivery_at:string|null;placed_at:string};
type Product={id:string;name:string;sku:string|null;stock_quantity:number;low_stock_threshold:number;archived_at:string|null};

const terminalStatuses=new Set(["delivered","cancelled","refunded"]);

export default function ControlRoomOperations(){
 const [orders,setOrders]=useState<Order[]>([]);
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState("");
 const [lastUpdated,setLastUpdated]=useState<Date|null>(null);

 const load=useCallback(async()=>{
  const db=getSupabaseBrowserClient();
  const [orderResult,productResult]=await Promise.all([
   db.from("orders").select("id,order_number,customer_name,status,estimated_delivery_at,placed_at").order("placed_at",{ascending:false}),
   db.from("products").select("id,name,sku,stock_quantity,low_stock_threshold,archived_at").is("archived_at",null).order("name")
  ]);
  if(orderResult.error)throw orderResult.error;
  if(productResult.error)throw productResult.error;
  setOrders((orderResult.data??[]) as Order[]);
  setProducts((productResult.data??[]) as Product[]);
  setLastUpdated(new Date());
 },[]);

 useEffect(()=>{
  let alive=true;
  let running=false;
  const run=async()=>{
   if(running||document.visibilityState!=="visible")return;
   running=true;
   try{await load();if(alive)setError("");}
   catch(e){if(alive)setError(e instanceof Error?e.message:"Unable to refresh the operations queue.");}
   finally{running=false;if(alive)setLoading(false);}
  };
  void run();
  const timer=window.setInterval(()=>{void run();},60_000);
  const onVisibility=()=>{if(document.visibilityState==="visible")void run();};
  document.addEventListener("visibilitychange",onVisibility);
  return()=>{alive=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",onVisibility);};
 },[load]);

 const overdue=useMemo(()=>orders.filter(order=>order.estimated_delivery_at&&!terminalStatuses.has(order.status)&&new Date(order.estimated_delivery_at).getTime()<Date.now()).sort((a,b)=>new Date(a.estimated_delivery_at!).getTime()-new Date(b.estimated_delivery_at!).getTime()),[orders]);
 const lowStock=useMemo(()=>products.filter(product=>product.stock_quantity<=product.low_stock_threshold).sort((a,b)=>(a.stock_quantity-a.low_stock_threshold)-(b.stock_quantity-b.low_stock_threshold)),[products]);
 const refresh=async()=>{setRefreshing(true);setError("");try{await load();}catch(e){setError(e instanceof Error?e.message:"Unable to refresh the operations queue.");}finally{setRefreshing(false);}};

 return <ControlRoomFrame title="Operations queue" subtitle="A live, read-only view of orders and stock that may need team attention.">
  <div className="control-stat-grid">
   <article className="control-stat"><span>Overdue deliveries</span><strong>{loading?"—":overdue.length}</strong></article>
   <article className="control-stat"><span>Low-stock products</span><strong>{loading?"—":lowStock.length}</strong></article>
   <article className="control-stat"><span>Orders monitored</span><strong>{loading?"—":orders.length}</strong></article>
   <article className="control-stat"><span>Active products</span><strong>{loading?"—":products.length}</strong></article>
  </div>
  <div className="control-section-head" style={{marginTop:22}}>
   <div><p className="eyebrow">QUEUE MONITORING</p><h2>Exceptions requiring review</h2></div>
   <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
    {lastUpdated&&<small aria-live="polite">Updated {lastUpdated.toLocaleTimeString("en-NG",{hour:"2-digit",minute:"2-digit"})} · Auto-refresh 60s</small>}
    <button type="button" className="control-refresh-button" onClick={refresh} disabled={refreshing}><RefreshCw size={14} className={refreshing?"spin":""}/>{refreshing?"Refreshing":"Refresh"}</button>
   </div>
  </div>
  {error&&<p className="control-message error" role="alert">{error}</p>}
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">FULFILMENT</p><h2><Truck size={19}/> Overdue deliveries</h2><small>Orders past their estimated delivery date that are not marked delivered, cancelled or refunded.</small></div><Link href="/control-room/orders/" className="control-text-button">Manage orders <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking delivery dates…</p>:overdue.length?overdue.map(order=><article className="control-product" key={order.id}><div className="control-product-image"><AlertTriangle size={18}/></div><div className="control-product-copy"><strong>{order.order_number} · {order.customer_name}</strong><span>{order.status.replaceAll("_"," ")}</span><small>Estimated delivery {new Date(order.estimated_delivery_at!).toLocaleDateString("en-NG")}</small></div></article>):<p className="control-empty">No overdue deliveries detected.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">INVENTORY</p><h2><Boxes size={19}/> Low-stock products</h2><small>Active products at or below their configured stock threshold.</small></div><Link href="/control-room/inventory/" className="control-text-button">Manage inventory <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking stock thresholds…</p>:lowStock.length?lowStock.map(product=><article className="control-product" key={product.id}><div className="control-product-image"><Boxes size={18}/></div><div className="control-product-copy"><strong>{product.name}</strong><span>{product.sku||"No SKU"}</span><small>{product.stock_quantity} in stock · Alert threshold {product.low_stock_threshold}</small></div></article>):<p className="control-empty">No low-stock products detected.</p>}
  </section>
  <p className="fragrance-profile-hint" style={{marginTop:14}}>This queue currently identifies exceptions for staff review. It does not automatically change order statuses, stock quantities or send customer messages.</p>
 </ControlRoomFrame>;
}
