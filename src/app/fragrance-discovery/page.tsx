"use client";
import Image from "next/image";
import Link from "next/link";
import {useMemo,useState} from "react";
import {ArrowLeft,ArrowUpRight,Sparkles,SlidersHorizontal} from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";
import {money} from "@/lib/products";
import {useCatalogProducts} from "@/lib/catalog";

export default function FragranceDiscoveryPage(){
 const {products,loading,error}=useCatalogProducts();
 const [family,setFamily]=useState("All");
 const [occasion,setOccasion]=useState("Any occasion");
 const [intensity,setIntensity]=useState("Any intensity");
 const profiled=useMemo(()=>products.filter(p=>p.fragranceProfile&&Boolean(p.fragranceProfile.scentFamily||p.fragranceProfile.topNotes.length||p.fragranceProfile.heartNotes.length||p.fragranceProfile.baseNotes.length)),[products]);
 const families=useMemo(()=>["All",...Array.from(new Set(profiled.flatMap(p=>(p.fragranceProfile?.scentFamily??"").split(",").map(x=>x.trim()).filter(Boolean))))],[profiled]);
 const occasions=useMemo(()=>["Any occasion",...Array.from(new Set(profiled.flatMap(p=>p.fragranceProfile?.occasion??[])))],[profiled]);
 const intensities=useMemo(()=>["Any intensity",...Array.from(new Set(profiled.map(p=>p.fragranceProfile?.intensity??"").filter(Boolean)))],[profiled]);
 const matches=useMemo(()=>profiled.filter(p=>{const f=p.fragranceProfile!;return (family==="All"||f.scentFamily.toLowerCase().split(",").map(x=>x.trim()).includes(family.toLowerCase()))&&(occasion==="Any occasion"||f.occasion.some(x=>x.toLowerCase()===occasion.toLowerCase()))&&(intensity==="Any intensity"||f.intensity.toLowerCase()===intensity.toLowerCase());}),[profiled,family,occasion,intensity]);
 return <main className="app-shell inner-screen fragrance-discovery-screen">
  <ScreenHeader title="Fragrance discovery"/>
  <section className="fragrance-discovery-hero"><p className="eyebrow"><Sparkles size={13}/> THE JAM SCENT FINDER</p><h1>A scent that<br/><em>feels like you.</em></h1><p>Explore fragrances by their scent family, character and the moments you want to wear them.</p><span className="fragrance-hero-orbit" aria-hidden="true"/></section>
  <section className="fragrance-filters" aria-label="Fragrance preferences">
   <div className="fragrance-filter-heading"><div><p className="eyebrow">YOUR PREFERENCES</p><h2>What are you drawn to?</h2></div><SlidersHorizontal size={19}/></div>
   <div className="fragrance-filter-group"><span>Scent family</span><div className="fragrance-choice-rail">{families.map(x=><button key={x} type="button" className={family===x?"active":""} aria-pressed={family===x} onClick={()=>setFamily(x)}>{x}</button>)}</div></div>
   <div className="fragrance-filter-group"><span>Where will you wear it?</span><div className="fragrance-choice-rail">{occasions.map(x=><button key={x} type="button" className={occasion===x?"active":""} aria-pressed={occasion===x} onClick={()=>setOccasion(x)}>{x}</button>)}</div></div>
   <div className="fragrance-filter-group"><span>Preferred intensity</span><div className="fragrance-choice-rail">{intensities.map(x=><button key={x} type="button" className={intensity===x?"active":""} aria-pressed={intensity===x} onClick={()=>setIntensity(x)}>{x}</button>)}</div></div>
  </section>
  <section className="fragrance-results"><div className="fragrance-results-heading"><div><p className="eyebrow">YOUR SCENT EDIT</p><h2>{matches.length} {matches.length===1?"match":"matches"}</h2></div><button type="button" onClick={()=>{setFamily("All");setOccasion("Any occasion");setIntensity("Any intensity");}}>Reset</button></div>
   {loading&&!products.length?<p className="fragrance-empty">Loading the JAM collection…</p>:error&&!products.length?<p className="fragrance-empty">The collection is temporarily unavailable. Please try again shortly.</p>:matches.length? <div className="fragrance-result-grid">{matches.map(p=><article className="fragrance-result-card" key={p.slug}><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`} className="fragrance-result-image">{p.image&&<Image src={p.image} alt={p.name} fill sizes="(max-width:650px) 42vw, 240px"/>}</Link><div className="fragrance-result-copy"><p className="eyebrow">{p.fragranceProfile?.scentFamily}</p><h3>{p.name}</h3><p>{[...(p.fragranceProfile?.topNotes??[]),...(p.fragranceProfile?.heartNotes??[]),...(p.fragranceProfile?.baseNotes??[])].join(" · ")}</p><strong>{money(p.price)}</strong><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`}>Explore fragrance <ArrowUpRight size={14}/></Link></div></article>)}</div>:<div className="fragrance-empty"><Sparkles size={22}/><h3>Your scent edit is being curated.</h3><p>We only recommend products with verified scent profiles. More matches will appear as JAM adds their notes and occasions.</p><Link href="/catalog/">Explore the full collection <ArrowUpRight size={15}/></Link></div>}
  </section>
  <div className="fragrance-discovery-foot"><Link href="/catalog/"><ArrowLeft size={15}/> Back to the collection</Link></div>
  <AppNavigation/>
 </main>;
}
