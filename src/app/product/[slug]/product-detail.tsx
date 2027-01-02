"use client";
import Image from "next/image";
import Link from "next/link";
import {ArrowLeft,Heart,ChevronDown,ShoppingBag,Minus,Plus,Check,ChevronUp,ChevronLeft,ChevronRight,Maximize2,X} from "lucide-react";
import {useEffect,useState} from "react";
import {money} from "@/lib/products";
import {useCatalogProducts} from "@/lib/catalog";
import AppNavigation from "@/components/app-navigation";
import ProductDiscoveryRail, { recordRecentlyViewed, saveFavorites } from "@/components/product-discovery-rail";

export default function ProductDetail({slug}:{slug:string}){
 const {products,loading}=useCatalogProducts();
 const product=products.find(p=>p.slug===slug);
 const [liked,setLiked]=useState(false);
 const [qty,setQty]=useState(1);
 const [added,setAdded]=useState(false);
 const [activeInfo,setActiveInfo]=useState<"overview"|"record">("overview");
 const [remaining,setRemaining]=useState(0);
 const [activeImage,setActiveImage]=useState(0);
 const [zoomOpen,setZoomOpen]=useState(false);
 const [touchStart,setTouchStart]=useState<number|null>(null);
 const gallery=product?.images?.length?product.images:[product?.image].filter((image):image is string=>!!image);
 const stockLimit=Math.min(10,Math.max(0,Number(product?.stockQuantity??10)));
 const showPrevious=()=>setActiveImage(index=>(index-1+Math.max(1,gallery.length))%Math.max(1,gallery.length));
 const showNext=()=>setActiveImage(index=>(index+1)%Math.max(1,gallery.length));
 useEffect(()=>{if(!zoomOpen)return;const onKeyDown=(event:KeyboardEvent)=>{if(event.key==="Escape")setZoomOpen(false);if(event.key==="ArrowLeft")showPrevious();if(event.key==="ArrowRight")showNext();};window.addEventListener("keydown",onKeyDown);return()=>window.removeEventListener("keydown",onKeyDown);},[zoomOpen,gallery.length]);
 useEffect(()=>{
  setActiveImage(0);setQty(1);setAdded(false);
  if(!product)return;
  recordRecentlyViewed(product.slug);
  try{
   setLiked((JSON.parse(localStorage.getItem("jam-favorites")||"[]") as string[]).includes(product.slug));
   const bag=JSON.parse(localStorage.getItem("jam-bag")||"[]") as {slug:string;qty:number}[];
   const current=bag.find(x=>x.slug===product.slug);
   setRemaining(Math.max(0,stockLimit-(Number(current?.qty)||0)));
  }catch{setRemaining(stockLimit);}
 },[product?.slug,stockLimit]);
 function toggleLike(){
  if(!product)return;
  const current=JSON.parse(localStorage.getItem("jam-favorites")||"[]") as string[];
  const next=current.includes(product.slug)?current.filter(x=>x!==product.slug):[...current,product.slug];
  saveFavorites(next);setLiked(next.includes(product.slug));
 }
 function addToBag(){
  if(!product)return;
  try{
   const parsed=JSON.parse(localStorage.getItem("jam-bag")||"[]");
   const current=Array.isArray(parsed)?parsed as {slug:string;qty:number}[]:[];
   const found=current.find(x=>x.slug===product.slug);
   const existing=Math.max(0,Math.floor(Number(found?.qty)||0));
   const allowed=Math.min(qty,Math.max(0,stockLimit-existing));
   if(!allowed)return;
   const next=found?current.map(x=>x.slug===product.slug?{...x,qty:existing+allowed}:x):[...current,{slug:product.slug,qty:allowed}];
   localStorage.setItem("jam-bag",JSON.stringify(next));setRemaining(stockLimit-existing-allowed);setAdded(true);
  }catch{localStorage.setItem("jam-bag",JSON.stringify([{slug:product.slug,qty}]));setRemaining(Math.max(0,stockLimit-qty));setAdded(true);}
 }
 if(!product){
  if(loading) return <main className="product-screen product-screen-pending" aria-busy="true"><AppNavigation/></main>;
  return <main className="app-shell inner-screen"><div className="product-not-found"><p className="eyebrow">JAM COLLECTION</p><h1>This piece isn’t available.</h1><p>It may have moved or is no longer listed.</p><Link href="/catalog/">Return to the collection <ChevronRight size={16}/></Link></div><AppNavigation/></main>;
 }
 const selectedImage=gallery[Math.min(activeImage,gallery.length-1)]||product.image;
 return <main className="product-screen">
  <section className="detail-visual" onTouchStart={event=>setTouchStart(event.touches[0]?.clientX??null)} onTouchEnd={event=>{if(touchStart===null)return;const endX=event.changedTouches[0]?.clientX;setTouchStart(null);if(endX===undefined)return;const delta=endX-touchStart;if(Math.abs(delta)>48&&gallery.length>1)(delta<0?showNext:showPrevious)();}}>
   <Image src={selectedImage} alt={product.name} fill priority sizes="(max-width:899px) 100vw, 52vw" className="detail-image"/>
   <button type="button" className="detail-image-open" onClick={()=>setZoomOpen(true)} aria-label="Open product image full screen"><Maximize2 size={17}/></button>
   <span className="detail-image-count">{String(activeImage+1).padStart(2,"0")} / {String(gallery.length).padStart(2,"0")}</span>
   <Link href="/catalog/" className="detail-back" aria-label="Back to collection"><ArrowLeft/></Link>
   <button className="detail-heart" onClick={toggleLike} aria-label={liked?"Remove from favourites":"Add to favourites"}><Heart fill={liked?"#252525":"none"}/></button>
   {gallery.length>1&&<><button type="button" className="gallery-arrow gallery-prev" onClick={showPrevious} aria-label="Previous product image"><ChevronLeft size={19}/></button><button type="button" className="gallery-arrow gallery-next" onClick={showNext} aria-label="Next product image"><ChevronRight size={19}/></button></>}
   {gallery.length>1&&<div className="product-gallery-thumbnails" aria-label="Choose product image">{gallery.map((image,index)=><button type="button" key={image+index} className={activeImage===index?"active":""} onClick={()=>setActiveImage(index)} aria-label={`View product image ${index+1}`} aria-pressed={activeImage===index}><Image src={image} alt="" fill sizes="64px"/></button>)}</div>}
  </section>
  {zoomOpen&&<div className="product-zoom-overlay" role="dialog" aria-modal="true" aria-label={`${product.name} image viewer`} onClick={()=>setZoomOpen(false)}><button type="button" className="product-zoom-close" onClick={()=>setZoomOpen(false)} aria-label="Close image viewer"><X size={22}/></button><span className="product-zoom-count">{activeImage+1} / {gallery.length}</span><div className="product-zoom-stage" onClick={event=>event.stopPropagation()}><Image src={selectedImage} alt={product.name} fill priority sizes="100vw" className="product-zoom-image"/></div>{gallery.length>1&&<><button type="button" className="product-zoom-arrow product-zoom-prev" onClick={event=>{event.stopPropagation();showPrevious();}} aria-label="Previous image"><ChevronLeft/></button><button type="button" className="product-zoom-arrow product-zoom-next" onClick={event=>{event.stopPropagation();showNext();}} aria-label="Next image"><ChevronRight/></button></>}</div>}
  <section className="detail-content">
   <header className="detail-identity">
    <div className="detail-tags"><span>{product.tag.toUpperCase()}</span>{product.demoListing&&<span className="detail-demo-tag">DEMO · NOT FOR SALE</span>}<span>JAM / OBJECT FILE</span>{typeof product.stockQuantity==="number"&&<span className={product.stockQuantity>0?"detail-stock-in":"detail-stock-out"}>{product.stockQuantity>0?"AVAILABLE":"UNAVAILABLE"}</span>}</div>
    <p className="eyebrow detail-type-line">{product.type.toUpperCase()} <span>／</span> {product.category.toUpperCase()}</p>
    <div className="detail-title-row"><h1>{product.name}</h1><strong>{money(product.price)}</strong></div>
    {product.sku&&<p className="detail-sku">JAM reference <strong>{product.sku}</strong></p>}
   </header>
   <section className="detail-intelligence" aria-label="Product information">
    <div className="detail-intelligence-heading"><span className="eyebrow">GET TO KNOW THE PIECE</span><span className="detail-index">01 — 02</span></div>
    <div className="detail-info-tabs" role="tablist" aria-label="Product information views">
     <button type="button" role="tab" aria-selected={activeInfo==="overview"} className={activeInfo==="overview"?"active":""} onClick={()=>setActiveInfo("overview")}>The overview</button>
     <button type="button" role="tab" aria-selected={activeInfo==="record"} className={activeInfo==="record"?"active":""} onClick={()=>setActiveInfo("record")}>Catalogue record</button>
    </div>
    {activeInfo==="overview"?<div className="detail-info-panel" role="tabpanel"><p>{product.description||"A considered piece from the JAM collection. Explore its catalogue details before adding it to your bag."}</p><span>SELECTED BY JAM</span></div>:<div className="detail-info-panel detail-record-grid" role="tabpanel"><div><span>COLLECTION</span><strong>{product.category}</strong></div><div><span>TYPE</span><strong>{product.type}</strong></div><div><span>REFERENCE</span><strong>{product.sku||"Not assigned"}</strong></div><div><span>LISTING</span><strong>{product.demoListing?"Preview listing":"JAM catalogue"}</strong></div></div>}
   </section>
   <section className="detail-acquisition" aria-label="Choose quantity">
    <div className="detail-acquisition-copy"><span className="eyebrow">MAKE IT YOURS</span><strong>Choose your quantity</strong><small>{remaining>0?remaining+" available to add":product.demoListing?"Preview listings cannot be purchased":"No additional quantity available"}</small></div>
    <div className="quantity"><button onClick={()=>setQty(Math.max(1,qty-1))} aria-label="Decrease quantity" disabled={qty===1}><Minus size={15}/></button><span>{qty}</span><button onClick={()=>setQty(Math.min(remaining,qty+1))} aria-label="Increase quantity" disabled={qty>=remaining}><Plus size={15}/></button></div>
   </section>
   {remaining===0&&<p className="detail-description">{product.demoListing?"This is an illustrative preview listing. It is not available to purchase.":stockLimit===0?"Currently out of stock.":"You have reached the available quantity for this product in your bag."}</p>}
   <div className="product-assurance"><Check size={15}/> Thoughtfully selected by JAM</div>
  </section>
  <div className="detail-discovery-wrap"><ProductDiscoveryRail mode="related" currentSlug={product.slug}/><ProductDiscoveryRail mode="recent" currentSlug={product.slug}/></div>
  <div className="purchase-bar"><button className="bag-add" onClick={addToBag} disabled={remaining===0||!!product.demoListing}><ShoppingBag size={18}/>{product.demoListing?"Preview only — not for sale":added?"Added to your bag":"Add to bag"}{!product.demoListing&&` · ${money(product.price*qty)}`}</button>{added&&<Link className="added-view-bag" href="/bag/">View your bag <ChevronDown size={14}/></Link>}</div>
  <AppNavigation/>
 </main>;
}
