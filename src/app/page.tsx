"use client";
import Image from "next/image";
import Link from "next/link";
import {ShoppingBag,Heart,ArrowUpRight,Sparkles,UserRound} from "lucide-react";
import {useEffect,useState} from "react";
import AppNavigation from "@/components/app-navigation";
import {products,money} from "@/lib/products";

const categories=[
  {name:"Perfumes",note:"Find your signature scent",index:"01"},
  {name:"Body mists",note:"Light, effortless layers",index:"02"},
  {name:"Watches",note:"Details that keep time",index:"03"},
  {name:"Bags",note:"Carry it with confidence",index:"04"},
  {name:"Beauty",note:"Everyday finishing touches",index:"05"},
  {name:"Gifting",note:"Thoughtful little gestures",index:"06"}
];

export default function HomePage(){
  const [saved,setSaved]=useState<string[]>([]);\n  const [avatar,setAvatar]=useState("");\n  const [signedIn,setSignedIn]=useState(false);
  useEffect(()=>{try{setSaved(JSON.parse(localStorage.getItem("jam-favorites")||"[]"));setAvatar(localStorage.getItem("jam-profile-avatar")||"");}catch{setSaved([]);} import("@/lib/supabase/client").then(({getSupabaseBrowserClient})=>getSupabaseBrowserClient().auth.getSession()).then(({data})=>setSignedIn(Boolean(data.session))).catch(()=>setSignedIn(false));},[]);
  function toggle(slug:string){
    const next=saved.includes(slug)?saved.filter(x=>x!==slug):[...saved,slug];
    setSaved(next);localStorage.setItem("jam-favorites",JSON.stringify(next));
  }
  return <main className="app-shell">
    <header className="profile-header">
      <div className="profile-left"><div className="avatar">{avatar?<Image src={avatar} alt="Your profile" fill sizes="44px" className="avatar-image"/>:signedIn?<UserRound size={20}/>: "J"}</div><div><p className="eyebrow">WELCOME TO JAM</p><p className="profile-name">Jomi’s Aura & Mart</p><p className="profile-location">Your everyday signature.</p></div></div>
      <Link href="/bag/" className="icon-button header-bag" aria-label="Shopping bag"><ShoppingBag size={20}/></Link>
    </header>
    <section className="campaign">
      <div className="campaign-copy"><span className="campaign-kicker"><Sparkles size={12}/> THE ART OF PRESENCE</span><h1>Find your<br/><em>signature.</em></h1><p>Scents that stay with you.<br/>Details that speak for you.</p><Link href="/catalog/" className="campaign-cta">Explore collection <ArrowUpRight size={16}/></Link></div>
      <div className="campaign-art"><div className="campaign-glow"/><Image src="https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=90" alt="Luxury fragrance campaign" fill priority sizes="(max-width:600px) 55vw,300px" className="campaign-image"/></div>
      <span className="campaign-index">THE JAM EDIT / 01</span>
    </section>
    <Link href="/catalog/" className="collection-ribbon" aria-label="Explore JAM collections"><span>THE JAM COLLECTIONS</span><div className="collection-ribbon-track"><b>PERFUMES</b><i>✦</i><b>BODY MISTS</b><i>✦</i><b>WATCHES</b><i>✦</i><b>BAGS</b><i>✦</i><b>BEAUTY</b><i>✦</i><b>GIFTING</b><i>✦</i></div><ArrowUpRight size={15}/></Link>\n    <section className="section-block category-section">
      <div className="section-heading"><div><p className="eyebrow">EXPLORE THE COLLECTION</p><h2>Find your kind of detail.</h2></div><Link href="/catalog/">All pieces <ArrowUpRight size={14}/></Link></div>
      <div className="category-grid">{categories.map(c=><Link key={c.name} href={`/catalog/?category=${encodeURIComponent(c.name)}`} className="category-tile"><span className="category-tile-index">{c.index}</span><span className="category-tile-copy"><strong>{c.name}</strong><small>{c.note}</small></span><ArrowUpRight size={16} className="category-tile-arrow"/></Link>)}</div>
    </section>
    <section className="section-block arrivals">
      <div className="section-heading"><div><p className="eyebrow">A CONSIDERED SELECTION</p><h2>New arrivals</h2></div><Link href="/catalog/">View all <ArrowUpRight size={14}/></Link></div>
      <div className="product-grid">{products.slice(0,4).map(p=><article className="product-card" key={p.slug}><Link href={`/product/${p.slug}/`} className="product-photo"><Image src={p.image} alt={p.name} fill sizes="(max-width:600px) 44vw,260px"/><span className="product-tag">{p.tag}</span></Link><button className={saved.includes(p.slug)?"favorite saved":"favorite"} onClick={()=>toggle(p.slug)} aria-label={saved.includes(p.slug)?`Remove ${p.name} from favourites`:`Add ${p.name} to favourites`}><Heart size={19} fill={saved.includes(p.slug)?"currentColor":"none"}/></button><div className="product-meta"><div><Link href={`/product/${p.slug}/`} className="product-name">{p.name}</Link><p>{p.type}</p></div><strong>{money(p.price)}</strong></div></article>)}</div>
    </section>
    <section className="brand-note"><span>JAM / THE EDIT</span><p>Good taste is in the details.<br/><em>Make every day feel considered.</em></p><Link href="/catalog/">Discover the edit <ArrowUpRight size={15}/></Link></section>
    <AppNavigation/>
  </main>;
}
