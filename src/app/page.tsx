"use client";
import Image from "next/image";
import Link from "next/link";
import { Bell, Heart, Home, Search, UserRound, ArrowUpRight, ShoppingBag, Sparkles } from "lucide-react";
import { useState } from "react";

const categories = ["All","Perfumes","Body mists","Watches","Bags","Beauty","Gifting"];
const products = [
 {name:"Amber Noir",type:"Eau de parfum · 100ml",price:"₦48,000",image:"https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85",tag:"Bestseller",slug:"amber-noir"},
 {name:"Santal 33",type:"Woody · Unisex",price:"₦62,000",image:"https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85",tag:"New",slug:"santal-33"}
];
export default function HomePage(){
 const [category,setCategory]=useState("All"); const [saved,setSaved]=useState<string[]>([]);
 return <main className="app-shell">
  <header className="profile-header"><div className="profile-left"><div className="avatar">J</div><div><p className="eyebrow">WELCOME BACK</p><p className="profile-name">Jomi’s Aura & Mart</p><p className="profile-location">Your everyday signature.</p></div></div><button className="icon-button notification" aria-label="Notifications"><Bell size={20}/><i/></button></header>
  <section className="campaign"><div className="campaign-copy"><span className="campaign-kicker"><Sparkles size={12}/> THE ART OF PRESENCE</span><h1>Find your<br/><em>signature.</em></h1><p>Scents that stay with you.<br/>Details that speak for you.</p><Link href="/product/amber-noir/" className="campaign-cta">Explore collection <ArrowUpRight size={16}/></Link></div><div className="campaign-art"><div className="campaign-glow"/><Image src="https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=90" alt="Sculptural luxury perfume bottle" fill priority sizes="(max-width: 600px) 55vw, 300px" className="campaign-image"/></div><span className="campaign-index">01 / 04</span></section>
  <section className="section-block"><div className="section-heading"><h2>Explore category</h2><Link href="/catalog/">View all <ArrowUpRight size={14}/></Link></div><div className="category-rail">{categories.map(c=><button key={c} onClick={()=>setCategory(c)} className={category===c?"category-pill active":"category-pill"}>{c}</button>)}</div></section>
  <section className="section-block arrivals"><div className="section-heading"><div><p className="eyebrow">CURATED FOR YOU</p><h2>New arrivals</h2></div><Link href="/catalog/">View all <ArrowUpRight size={14}/></Link></div><div className="product-grid">{products.map(p=><article className="product-card" key={p.slug}><Link href={`/product/${p.slug}/`} className="product-photo"><Image src={p.image} alt={p.name} fill sizes="(max-width:600px) 44vw, 260px"/><span className="product-tag">{p.tag}</span></Link><button className={saved.includes(p.slug)?"favorite saved":"favorite"} onClick={()=>setSaved(s=>s.includes(p.slug)?s.filter(x=>x!==p.slug):[...s,p.slug])} aria-label="Save product"><Heart size={19} fill={saved.includes(p.slug)?"currentColor":"none"}/></button><div className="product-meta"><div><Link href={`/product/${p.slug}/`} className="product-name">{p.name}</Link><p>{p.type}</p></div><strong>{p.price}</strong></div></article>)}</div></section>
  <section className="brand-note"><span>JAM / THE EDIT</span><p>Good taste is in the details.<br/><em>Make every day feel considered.</em></p><Link href="/catalog/">Discover the edit <ArrowUpRight size={15}/></Link></section>
  <nav className="bottom-nav" aria-label="Main navigation"><Link className="nav-item selected" href="/"><Home size={21}/><span>Home</span></Link><Link className="nav-item" href="/catalog/"><Search size={21}/><span>Catalog</span></Link><Link className="nav-item" href="/favorites/"><Heart size={21}/><span>Favorites</span></Link><Link className="nav-item" href="/profile/"><UserRound size={21}/><span>Profile</span></Link></nav>
 </main>
}
