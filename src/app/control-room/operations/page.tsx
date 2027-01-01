"use client";

import {useCallback,useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {AlertTriangle,ArrowUpRight,Boxes,ClipboardList,RefreshCw,Truck,PackageX,MapPin,ShieldAlert} from "lucide-react";
import ControlRoomFrame from "@/components/control-room-frame";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

type Order={id:string;order_number:string;customer_name:string;status:string;estimated_delivery_at:string|null;placed_at:string;tracking_number:string|null;tracking_url:string|null;tracking_carrier:string|null;requires_manual_review:boolean};
type Product={id:string;name:string;sku:string|null;stock_quantity:number;low_stock_threshold:number;archived_at:string|null};
type OperationsAlert={id:string;alert_type:string;severity:string;title:string;description:string;status:"open"|"acknowledged"|"resolved";last_seen_at:string;entity_type:"order"|"product";entity_id:string;assigned_to:string|null;escalation_level:number};
type OperationsAssignee={user_id:string;email:string;role:string};
type AdminNotification={id:string;title:string;body:string;created_at:string;read_at:string|null};

const terminalStatuses=new Set(["delivered","cancelled","refunded"]);
const trackedStatuses=new Set(["shipped","out_for_delivery"]);

export default function ControlRoomOperations(){
 const [orders,setOrders]=useState<Order[]>([]);
 const [products,setProducts]=useState<Product[]>([]);
 const [alerts,setAlerts]=useState<OperationsAlert[]>([]);
 const [assignees,setAssignees]=useState<OperationsAssignee[]>([]);
 const [notifications,setNotifications]=useState<AdminNotification[]>([]);
 const [acknowledging,setAcknowledging]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState("");
 const [lastUpdated,setLastUpdated]=useState<Date|null>(null);
 const [canViewOrders,setCanViewOrders]=useState(false);
 const [canViewInventory,setCanViewInventory]=useState(false);

 const load=useCallback(async()=>{
  const db=getSupabaseBrowserClient();
  const {data:sessionData,error:sessionError}=await db.auth.getSession();
  if(sessionError)throw sessionError;
  const actor=sessionData.session?.user;
  if(!actor)throw new Error("Sign in to use the operations queue.");
  const {data:membership,error:membershipError}=await db.from("admin_users").select("role,permissions").eq("user_id",actor.id).maybeSingle();
  if(membershipError)throw membershipError;
  if(!membership)throw new Error("This account is not authorised for JAM operations.");
  const owner=membership.role==="owner",permissions=Array.isArray(membership.permissions)?membership.permissions as string[]:[];
  const allowOrders=owner||permissions.includes("orders"),allowInventory=owner||permissions.includes("inventory");
  setCanViewOrders(allowOrders);setCanViewInventory(allowInventory);
  const {error:scanError}=await db.rpc("refresh_jam_operations_alerts");
  if(scanError)throw scanError;
  let orderRows:Order[]=[];
  let productRows:Product[]=[];
  if(allowOrders){const {data,error}=await db.from("orders").select("id,order_number,customer_name,status,estimated_delivery_at,placed_at,tracking_number,tracking_url,tracking_carrier,requires_manual_review").order("placed_at",{ascending:false});if(error)throw error;orderRows=(data??[]) as Order[];}
  if(allowInventory){const {data,error}=await db.from("products").select("id,name,sku,stock_quantity,low_stock_threshold,archived_at").is("archived_at",null).order("name");if(error)throw error;productRows=(data??[]) as Product[];}
  const {data:alertData,error:alertError}=await db.from("operations_alerts").select("id,alert_type,severity,title,description,status,last_seen_at,entity_type,entity_id,assigned_to,escalation_level").neq("status","resolved").order("last_seen_at",{ascending:false}).limit(100);
  if(alertError)throw alertError;
  const [{data:assigneeData,error:assigneeError},{data:notificationData,error:notificationError}]=await Promise.all([
   db.rpc("admin_list_operations_assignees"),
   db.from("admin_notifications").select("id,title,body,created_at,read_at").is("read_at",null).order("created_at",{ascending:false}).limit(8)
  ]);
  if(assigneeError)throw assigneeError;
  if(notificationError)throw notificationError;
  setOrders(orderRows);setProducts(productRows);setAlerts((alertData??[]) as OperationsAlert[]);
  setAssignees((assigneeData??[]) as OperationsAssignee[]);setNotifications((notificationData??[]) as AdminNotification[]);
  setLastUpdated(new Date());
 },[]););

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
 const acknowledge=async(alertId:string)=>{
  setAcknowledging(alertId);setError("");
  try{const {error}=await getSupabaseBrowserClient().rpc("admin_acknowledge_operations_alert",{p_alert_id:alertId});if(error)throw error;await load();}
  catch(e){setError(e instanceof Error?e.message:"Unable to acknowledge this alert.");}
  finally{setAcknowledging(null);}
 };
 const assign=async(alertId:string,assigneeId:string)=>{
  setError("");
  try{const {error}=await getSupabaseBrowserClient().rpc("admin_assign_operations_alert",{p_alert_id:alertId,p_assignee:assigneeId||null});if(error)throw error;await load();}
  catch(e){setError(e instanceof Error?e.message:"Unable to assign this alert.");}
 };
 const markNotificationRead=async(notificationId:string)=>{
  try{const {error}=await getSupabaseBrowserClient().from("admin_notifications").update({read_at:new Date().toISOString()}).eq("id",notificationId);if(error)throw error;setNotifications(current=>current.filter(item=>item.id!==notificationId));}
  catch(e){setError(e instanceof Error?e.message:"Unable to update notification.");}
 };
 const refresh=async()=>{setRefreshing(true);setError("");try{await load();}catch(e){setError(e instanceof Error?e.message:"Unable to refresh the operations queue.");}finally{setRefreshing(false);}};

 return <ControlRoomFrame title="Operations queue" subtitle="A live view of orders and inventory exceptions that may need team attention.">
  <div className="control-stat-grid">
   <article className="control-stat"><span>Overdue deliveries</span><strong>{loading?"—":canViewOrders?overdue.length:"—"}</strong></article>
   <article className="control-stat"><span>Tracking gaps</span><strong>{loading?"—":canViewOrders?trackingGaps.length:"—"}</strong></article>
   <article className="control-stat"><span>Manual reviews</span><strong>{loading?"—":canViewOrders?manualReview.length:"—"}</strong></article>
   <article className="control-stat"><span>Out of stock</span><strong>{loading?"—":canViewInventory?outOfStock.length:"—"}</strong></article>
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
   <div className="control-section-head"><div><p className="eyebrow">TEAM NOTIFICATIONS</p><h2><ShieldAlert size={19}/> Notification centre</h2><small>Private in-app alerts for authorised JAM administrators. No customer messages are sent.</small></div><span className="control-count">{notifications.length} unread</span></div>
   {loading?<p className="control-empty">Loading notifications…</p>:notifications.length?notifications.map(item=><article className="control-product" key={item.id}><div className="control-product-image"><ShieldAlert size={18}/></div><div className="control-product-copy"><strong>{item.title}</strong><span>{item.body}</span><small>{new Date(item.created_at).toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"})}</small></div><button type="button" className="control-refresh-button" onClick={()=>markNotificationRead(item.id)}>Mark read</button></article>):<p className="control-empty">You are all caught up.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">PERSISTENT ALERT REGISTER</p><h2><ShieldAlert size={19}/> Active operational alerts</h2><small>Alerts are recorded in Supabase, retained between visits and re-opened if the underlying issue returns.</small></div><span className="control-count">{alerts.filter(a=>a.status==="open").length} open · {alerts.filter(a=>a.status==="acknowledged").length} acknowledged</span></div>
   {loading?<p className="control-empty">Loading alert register…</p>:alerts.length?alerts.map(alert=><article className="control-product" key={alert.id}>
    <div className="control-product-image">{alert.severity==="critical"?<AlertTriangle size={18}/>:<ClipboardList size={18}/>}</div>
    <div className="control-product-copy"><strong>{alert.title}</strong><span>{alert.description}</span><small>{alert.status==="acknowledged"?"Acknowledged": "Open"} · Last detected {new Date(alert.last_seen_at).toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"})}</small></div>
    <div className="control-product-actions">
     <label className="control-alert-assignee"><span>Assigned to</span><select aria-label={`Assign ${alert.title}`} value={alert.assigned_to??""} onChange={event=>assign(alert.id,event.target.value)}><option value="">Unassigned</option>{assignees.map(person=><option key={person.user_id} value={person.user_id}>{person.email} · {person.role}</option>)}</select></label>
     {alert.escalation_level>0&&<span className="control-count">Escalated · L{alert.escalation_level}</span>}
     {alert.entity_type==="order"&&canViewOrders?<Link href="/control-room/orders/" className="control-text-button">Open order <ArrowUpRight size={14}/></Link>:alert.entity_type==="product"&&canViewInventory?<Link href="/control-room/inventory/" className="control-text-button">Open inventory <ArrowUpRight size={14}/></Link>:null}
     {alert.status==="open"&&<button type="button" className="control-refresh-button" onClick={()=>acknowledge(alert.id)} disabled={acknowledging===alert.id}>{acknowledging===alert.id?"Saving…":"Acknowledge"}</button>}
    </div>
   </article>):<p className="control-empty">No active alerts. The register will populate when an operational exception is detected.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">FULFILMENT</p><h2><Truck size={19}/> Overdue deliveries</h2><small>Non-terminal orders past their estimated delivery date.</small></div><Link href="/control-room/orders/" className="control-text-button">Manage orders <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking delivery dates…</p>:!canViewOrders?<p className="control-empty">Order details are not included in this staff permission set.</p>:overdue.length?overdue.map(order=><article className="control-product" key={order.id}><div className="control-product-image"><AlertTriangle size={18}/></div><div className="control-product-copy"><strong>{order.order_number} · {order.customer_name}</strong><span>{order.status.replaceAll("_"," ")}</span><small>Estimated delivery {new Date(order.estimated_delivery_at!).toLocaleDateString("en-NG")}</small></div></article>):<p className="control-empty">No overdue deliveries detected.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">TRACKING QUALITY</p><h2><MapPin size={19}/> Shipped orders missing tracking</h2><small>Orders marked shipped or out for delivery without both a tracking number and tracking link.</small></div><Link href="/control-room/orders/" className="control-text-button">Review orders <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking tracking details…</p>:!canViewOrders?<p className="control-empty">Order details are not included in this staff permission set.</p>:trackingGaps.length?trackingGaps.map(order=><article className="control-product" key={order.id}><div className="control-product-image"><Truck size={18}/></div><div className="control-product-copy"><strong>{order.order_number} · {order.customer_name}</strong><span>{order.status.replaceAll("_"," ")} · {order.tracking_carrier||"Carrier not set"}</span><small>{!order.tracking_number?"Tracking number missing":"Tracking URL missing"}</small></div></article>):<p className="control-empty">All shipped orders have the required tracking details.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">EXCEPTION HANDLING</p><h2><ShieldAlert size={19}/> Orders requiring manual review</h2><small>Orders explicitly flagged for staff review.</small></div><Link href="/control-room/orders/" className="control-text-button">Review orders <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking review flags…</p>:!canViewOrders?<p className="control-empty">Order details are not included in this staff permission set.</p>:manualReview.length?manualReview.map(order=><article className="control-product" key={order.id}><div className="control-product-image"><ClipboardList size={18}/></div><div className="control-product-copy"><strong>{order.order_number} · {order.customer_name}</strong><span>{order.status.replaceAll("_"," ")}</span><small>Manual review flag is active</small></div></article>):<p className="control-empty">No orders are currently flagged for manual review.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">INVENTORY</p><h2><PackageX size={19}/> Out-of-stock products</h2><small>Published catalogue availability should be reviewed before promotion or replenishment.</small></div><Link href="/control-room/inventory/" className="control-text-button">Manage inventory <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking stock levels…</p>:!canViewInventory?<p className="control-empty">Inventory details are not included in this staff permission set.</p>:outOfStock.length?outOfStock.map(product=><article className="control-product" key={product.id}><div className="control-product-image"><PackageX size={18}/></div><div className="control-product-copy"><strong>{product.name}</strong><span>{product.sku||"No SKU"}</span><small>Zero units available</small></div></article>):<p className="control-empty">No active products are out of stock.</p>}
  </section>
  <section className="control-module-card" style={{marginTop:14}}>
   <div className="control-section-head"><div><p className="eyebrow">REPLENISHMENT</p><h2><Boxes size={19}/> Low-stock products</h2><small>Products above zero but at or below their configured threshold.</small></div><Link href="/control-room/inventory/" className="control-text-button">Manage inventory <ArrowUpRight size={14}/></Link></div>
   {loading?<p className="control-empty">Checking stock thresholds…</p>:!canViewInventory?<p className="control-empty">Inventory details are not included in this staff permission set.</p>:lowStock.length?lowStock.map(product=><article className="control-product" key={product.id}><div className="control-product-image"><Boxes size={18}/></div><div className="control-product-copy"><strong>{product.name}</strong><span>{product.sku||"No SKU"}</span><small>{product.stock_quantity} in stock · Alert threshold {product.low_stock_threshold}</small></div></article>):<p className="control-empty">No low-stock products detected.</p>}
  </section>
  <p className="fragrance-profile-hint" style={{marginTop:14}}>Operational scans run independently every five minutes. Critical alerts escalate after 30 minutes without resolution; warning alerts after two hours. Escalations and assignments appear in the private admin notification centre. External customer messaging is not enabled.</p>
 </ControlRoomFrame>;
}
