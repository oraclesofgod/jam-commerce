"use client";

import {useCallback,useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {AlertTriangle,ArrowUpRight,Boxes,ClipboardList,RefreshCw,Truck,PackageX,MapPin,ShieldAlert} from "lucide-react";
import ControlRoomFrame from "@/components/control-room-frame";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

type Order={id:string;order_number:string;customer_name:string;status:string;estimated_delivery_at:string|null;placed_at:string;tracking_number:string|null;tracking_url:string|null;tracking_carrier:string|null;requires_manual_review:boolean};
type Product={id:string;name:string;sku:string|null;stock_quantity:number;low_stock_threshold:number;archived_at:string|null};
type OperationsAlert={id:string;alert_type:string;severity:string;title:string;description:string;status:"open"|"acknowledged"|"resolved";last_seen_at:string;entity_type:"order"|"product";entity_id:string};

const terminalStatuses=new Set(["delivered","cancelled","refunded"]);
const trackedStatuses=new Set(["shipped","out_for_delivery"]);

export default function ControlRoomOperations(){
 const [orders,setOrders]=useState<Order[]>([]);
 const [products,setProducts]=useState<Product[]>([]);
 const [alerts,setAlerts]=useState<OperationsAlert[]>([]);
 const [acknowledging,setAcknowledging]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState("");
 const [lastUpdated,setLastUpdated]=useState<Date|null>(null);

 const load=useCallback(async()=>{
  const db=getSupabaseBrowserClient();
  const {error:scanError}=await db.rpc("refresh_jam_operations_alerts");
  if(scanError)throw scanError;
  const [orderResult,productResult,alertResult]=await Promise.all([
   db.from("orders").select("id,order_number,customer_name,status,estimated_delivery_at,placed_at,tracking_number,tracking_url,tracking_carrier,requires_manual_review").order("placed_at",{ascending:false}),
   db.from("products").select("id,name,sku,stock_quantity,low_stock_threshold,archived_at").is("archived_at",null).order("name"),
   db.from("operations_alerts").select("id,alert_type,severity,title,description,status,last_seen_at,entity_type,entity_id").neq("status","resolved").order("last_seen_at",{ascending:false}).limit(100)
  ]);
  if(orderResult.error)throw orderResult.error;
  if(productResult.error)throw productResult.error;
  if(alertResult.error)throw alertResult.error;
  setOrders((orderResult.data??[]) as Order[]);
  setProducts((productResult.data??[]) as Product[]);
  setAlerts((alertResult.data??[]) as OperationsAlert[]);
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
 const trackingGaps=useMemo(()=>orders.filter(order=>trackedStatuses.has(order.status)&&(!order.tracking_number||!order.tracking_url)),[orders]);
 const manualReview=useMemo(()=>orders.filter(order=>order.requires_manual_review&&!terminalStatuses.has(order.status)),[orders]);
 const outOfStock=useMemo(()=>products.filter(product=>product.stock_quantity===0),[products]);
 const lowStock=useMemo(()=>products.filter(product=>product.stock_quantity>0&&product.stock_quantity<=product.low_stock_threshold).sort((a,b)=>(a.stock_quantity-a.low_stock_threshold)-(b.stock_quantity-b.low_stock_threshold)),[products]);
 const acknowledge=async(alertId:string)=>{\n  setAcknowledging(alertId);setError("");\n  try{const {error}=await getSupabaseBrowserClient().rpc("admin_acknowledge_operations_alert",{p_alert_id:alertId});if(error)throw error;await load();}\n  catch(e){setError(e instanceof Error?e.message:"Unable to acknowledge this alert.");}\n  finally{setAcknowledging(null);}\n };\n const refresh=async()=>{setRefreshing(true);setError("");try{await load();}catch(e){setError(e instanceof Error?e.message:"Unable to refresh the operations queue.");}finally{setRefreshing(false);}};

 return <ControlRoomFrame title="Operations queue" subtitle="A live view of orders and inventory exceptions that may need team attention.">
  <div className="control-stat-grid">
   <article className="control-stat"><span>Overdue deliveries</span><strong>{loading?"—":overdue.length}</strong></article>
   <article className="control-stat"><span>Tracking gaps</span><strong>{loading?"—":trackingGaps.length}</strong></article>
   <article className="control-stat"><span>Manual reviews</span><strong>{loading?"—":manualReview.length}</strong></article>
   <article className="control-stat"><span>Out of stock</span><strong>{loading?"—":outOfStock.length}</strong></article>
  </div>
  <div className="control-section-head" style={{marginTop:22}}>
   <div><p className="eyebrow">AUTOMATED EXCEPTION CHECKS</p><h2>Items requiring review</h2></div>
   <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
    {lastUpdated&&<small aria-live="polite">Updated {lastUpdated.toLocaleTimeString("en-NG",{hour:"2-digit",minute:"2-digit"})} · Auto-refresh 60s</small>}
    <button type="button" className="control-refresh-button" onClick={refresh} disabled={refreshing}><RefreshCw size={14} className={refreshing?"spin":""}/>{refreshing?"Refreshing":"Refresh"}</button>
   </div>
  </div>
  {error&&<p className="control-message error" role="alert">{error}</p>}
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">PERSISTENT ALERT REGISTER</p><h2><ShieldAlert size={19}/> Active operational alerts</h2><small>Alerts are recorded in Supabase, retained between visits and re-opened if the underlying issue returns.</small></div><span className="control-count">{alerts.filter(a=>a.status==="open").length} open · {alerts.filter(a=>a.status==="acknowledged").length} acknowledged</span></div>
   {loading?<p className="control-empty">Loading alert register…</p>:alerts.length?alerts.map(alert=><article className="control-product" key={alert.id}>
    <div className="control-product-image">{alert.severity==="critical"?<AlertTriangle size={18}/>:<ClipboardList size={18}/>}</div>
    <div className="control-product-copy"><strong>{alert.title}</strong><span>{alert.description}</span><small>{alert.status==="acknowledged"?"Acknowledged": "Open"} · Last detected {new Date(alert.last_seen_at).toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"})}</small></div>
    <div className="control-product-actions">
     {alert.entity_type==="order"?<Link href="/control-room/orders/" className="control-text-button">Open order <ArrowUpRight size={14}/></Link>:<Link href="/control-room/inventory/" className="control-text-button">Open inventory <ArrowUpRight size={14}/></Link>}
     {alert.status==="open"&&<button type="button" className="control-refresh-button" onClick={()=>acknowledge(alert.id)} disabled={acknowledging===alert.id}>{acknowledging===alert.id?"Saving…":"Acknowledge"}</button>}
    </div>
   </article>):<p className="control-empty">No active alerts. The register will populate when an operational exception is detected.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">FULFILMENT</p><h2><Truck size={19}/> Overdue deliveries</h2><small>Non-terminal orders past their estimated delivery date.</small></div><Link href="/control-room/orders/" className="control-text-button">Manage orders <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking delivery dates…</p>:overdue.length?overdue.map(order=><article className="control-product" key={order.id}><div className="control-product-image"><AlertTriangle size={18}/></div><div className="control-product-copy"><strong>{order.order_number} · {order.customer_name}</strong><span>{order.status.replaceAll("_"," ")}</span><small>Estimated delivery {new Date(order.estimated_delivery_at!).toLocaleDateString("en-NG")}</small></div></article>):<p className="control-empty">No overdue deliveries detected.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">TRACKING QUALITY</p><h2><MapPin size={19}/> Shipped orders missing tracking</h2><small>Orders marked shipped or out for delivery without both a tracking number and tracking link.</small></div><Link href="/control-room/orders/" className="control-text-button">Review orders <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking tracking details…</p>:trackingGaps.length?trackingGaps.map(order=><article className="control-product" key={order.id}><div className="control-product-image"><Truck size={18}/></div><div className="control-product-copy"><strong>{order.order_number} · {order.customer_name}</strong><span>{order.status.replaceAll("_"," ")} · {order.tracking_carrier||"Carrier not set"}</span><small>{!order.tracking_number?"Tracking number missing":"Tracking URL missing"}</small></div></article>):<p className="control-empty">All shipped orders have the required tracking details.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">EXCEPTION HANDLING</p><h2><ShieldAlert size={19}/> Orders requiring manual review</h2><small>Orders explicitly flagged for staff review.</small></div><Link href="/control-room/orders/" className="control-text-button">Review orders <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking review flags…</p>:manualReview.length?manualReview.map(order=><article className="control-product" key={order.id}><div className="control-product-image"><ClipboardList size={18}/></div><div className="control-product-copy"><strong>{order.order_number} · {order.customer_name}</strong><span>{order.status.replaceAll("_"," ")}</span><small>Manual review flag is active</small></div></article>):<p className="control-empty">No orders are currently flagged for manual review.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">INVENTORY</p><h2><PackageX size={19}/> Out-of-stock products</h2><small>Published catalogue availability should be reviewed before promotion or replenishment.</small></div><Link href="/control-room/inventory/" className="control-text-button">Manage inventory <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking stock levels…</p>:outOfStock.length?outOfStock.map(product=><article className="control-product" key={product.id}><div className="control-product-image"><PackageX size={18}/></div><div className="control-product-copy"><strong>{product.name}</strong><span>{product.sku||"No SKU"}</span><small>Zero units available</small></div></article>):<p className="control-empty">No active products are out of stock.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">REPLENISHMENT</p><h2><Boxes size={19}/> Low-stock products</h2><small>Products above zero but at or below their configured threshold.</small></div><Link href="/control-room/inventory/" className="control-text-button">Manage inventory <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking stock thresholds…</p>:lowStock.length?lowStock.map(product=><article className="control-product" key={product.id}><div className="control-product-image"><Boxes size={18}/></div><div className="control-product-copy"><strong>{product.name}</strong><span>{product.sku||"No SKU"}</span><small>{product.stock_quantity} in stock · Alert threshold {product.low_stock_threshold}</small></div></article>):<p className="control-empty">No low-stock products detected.</p>}
  </section>
  <p className="fragrance-profile-hint" style={{marginTop:14}}>The alert register persists exceptions and staff acknowledgements. Scans currently run when an authorised admin opens or refreshes this page; independent scheduled scans and outbound customer notifications remain separate stages.</p>
 </ControlRoomFrame>;
}
