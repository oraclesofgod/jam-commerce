"use client";
import Image from "next/image";
import Link from "next/link";
import {ShoppingBag,Heart,ArrowUpRight,UserRound} from "lucide-react";
import {useEffect,useState} from "react";
import AppNavigation from "@/components/app-navigation";
import {money} from "@/lib/products";
import {useCatalogProducts} from "@/lib/catalog";


function readStoredCustomerName(){
  try {
    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!projectUrl) return "";
    const projectRef = new URL(projectUrl).hostname.split(".")[0];
    const raw = localStorage.getItem(`sb-${projectRef}-auth-token`);
    if (!raw) return "";
    const decoded = raw.startsWith("base64-")
      ? atob(raw.slice(7).replace(/-/g, "+").replace(/_/g, "/"))
      : raw;
    const session = JSON.parse(decoded);
    return String(session.user?.user_metadata?.full_name || "").trim().split(" ")[0];
  } catch { return ""; }
}

export default function HomePage(){
  const {products}=useCatalogProducts();
  const [saved,setSaved]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem("jam-favorites")||"[]");}catch{return [];}});
  const [avatar,setAvatar]=useState(()=>{try{return localStorage.getItem("jam-profile-avatar")||"";}catch{return "";}});
  const [customerName,setCustomerName]=useState(readStoredCustomerName);
  const [announcement,setAnnouncement]=useState("");
  const [campaign,setCampaign]=useState({title:"Find your",emphasis:"signature.",copy:"Scents that stay with you. Details that speak for you.",ctaLabel:"Explore collection",ctaUrl:"/catalog/"});
  useEffect(()=>{import("@/lib/supabase/client").then(async({getSupabaseBrowserClient})=>{const db=getSupabaseBrowserClient();const [{data:session},{data:settings}]=await Promise.all([db.auth.getSession(),db.from("storefront_settings").select("setting_key,setting_value").in("setting_key",["announcement_bar","home_campaign"])]);const name=String(session.session?.user.user_metadata?.full_name||"").trim().split(" ")[0];setCustomerName(name);const bar=(settings??[]).find(x=>x.setting_key==="announcement_bar")?.setting_value as any;const hero=(settings??[]).find(x=>x.setting_key==="home_campaign")?.setting_value as any;if(bar?.text)setAnnouncement(String(bar.text));if(hero)setCampaign(old=>({...old,title:String(hero.title||old.title),emphasis:String(hero.emphasis||old.emphasis),copy:String(hero.copy||old.copy),ctaLabel:String(hero.cta_label||old.ctaLabel),ctaUrl:String(hero.cta_url||old.ctaUrl).startsWith("/")?String(hero.cta_url||old.ctaUrl):"/catalog/"}));}).catch(()=>{});},[]);
  function toggle(slug:string){
    const next=saved.includes(slug)?saved.filter(x=>x!==slug):[...saved,slug];
    setSaved(next);localStorage.setItem("jam-favorites",JSON.stringify(next));
  }
  return <main className="app-shell">
    <header className="profile-header">
      <div className="profile-left"><div className="avatar">{avatar?<Image src={avatar} alt="Your profile" fill sizes="44px" className="avatar-image"/>:<UserRound size={20}/>}</div><div><p className="eyebrow">{customerName?"WELCOME BACK":"WELCOME TO JAM"}</p><p className="profile-name">{customerName?`Hello, ${customerName}`:"Welcome to JAM"}</p><p className="profile-location">What would you love to find today?</p></div></div>
      <Link href="/bag/" className="icon-button header-bag" aria-label="Shopping bag"><ShoppingBag size={20}/></Link>
    </header>
    {announcement&&<div className="jam-announcement">{announcement}</div>}
    <section className="campaign">
      <div className="campaign-copy"><span className="campaign-kicker">THE ART OF PRESENCE</span><h1>{campaign.title}<br/><em>{campaign.emphasis}</em></h1><p>{campaign.copy}</p><Link href={campaign.ctaUrl} className="campaign-cta">{campaign.ctaLabel} <ArrowUpRight size={16}/></Link></div>
      <div className="campaign-art"><div className="campaign-glow"/><Image src="https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=90" alt="Luxury fragrance campaign" fill priority sizes="(max-width:600px) 55vw,300px" className="campaign-image"/></div>
    </section>
    <Link href="/catalog/" className="collection-ribbon" aria-label="Explore JAM collections"><span>THE JAM COLLECTIONS</span><div className="collection-ribbon-window"><div className="collection-ribbon-track"><span>PERFUMES <i>✦</i> BODY MISTS <i>✦</i> WATCHES <i>✦</i> BAGS <i>✦</i> BEAUTY <i>✦</i> GIFTING <i>✦</i></span><span aria-hidden="true">PERFUMES <i>✦</i> BODY MISTS <i>✦</i> WATCHES <i>✦</i> BAGS <i>✦</i> BEAUTY <i>✦</i> GIFTING <i>✦</i></span></div></div><ArrowUpRight size={15}/></Link>
    <section className="section-block arrivals">
      <div className="section-heading"><div><p className="eyebrow">A CONSIDERED SELECTION</p><h2>New arrivals</h2></div><Link href="/catalog/">View all <ArrowUpRight size={14}/></Link></div>
      <div className="product-grid">{products.slice(0,4).map(p=><article className="product-card" key={p.slug}><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`} className="product-photo"><Image src={p.image} alt={p.name} fill sizes="(max-width:600px) 44vw,260px"/><span className="product-tag">{p.tag}</span></Link><button className={saved.includes(p.slug)?"favorite saved":"favorite"} onClick={()=>toggle(p.slug)} aria-label={saved.includes(p.slug)?`Remove ${p.name} from favourites`:`Add ${p.name} to favourites`}><Heart size={19} fill={saved.includes(p.slug)?"currentColor":"none"}/></button><div className="product-meta"><div><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`} className="product-name">{p.name}</Link><p>{p.type}</p></div><strong>{money(p.price)}</strong></div></article>)}</div>
    </section>
    <section className="brand-note"><span>JAM / THE EDIT</span><p>Good taste is in the details.<br/><em>Make every day feel considered.</em></p><Link href="/catalog/">Discover the edit <ArrowUpRight size={15}/></Link></section>
    <AppNavigation/>
  </main>;
}
