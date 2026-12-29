"use client";
import Image from "next/image";
import Link from "next/link";
import {useMemo,useState} from "react";
import {ArrowLeft,ArrowUpRight,Sparkles,SlidersHorizontal,Search,RotateCcw,CheckCircle2} from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";
import {money} from "@/lib/products";
import {useCatalogProducts,type StoreProduct} from "@/lib/catalog";
type RankedProduct={product:StoreProduct;score:number;reasons:string[]};
const scentChoices=["Any scent","Fresh","Floral","Woody","Oriental","Amber","Citrus","Aquatic","Musk","Sweet"];
function rankProduct(p:StoreProduct,objective:string,scent:string,occasion:string,budget:number):RankedProduct{
 const f=p.fragranceProfile;const hay=[p.name,p.type,p.category,p.description,p.tag,f?.scentFamily,...(f?.topNotes??[]),...(f?.heartNotes??[]),...(f?.baseNotes??[]),...(f?.occasion??[])].join(" ").toLowerCase();
 const terms=objective.toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>2);const reasons:string[]=[];let score=0;
 const matched=terms.filter(t=>hay.includes(t));score+=Math.min(48,matched.length*12);
 if(matched.length)reasons.push("Matches "+matched.slice(0,3).join(", "));
 if(scent!=="Any scent"&&f&&[f.scentFamily,...f.topNotes,...f.heartNotes,...f.baseNotes].join(" ").toLowerCase().includes(scent.toLowerCase())){score+=35;reasons.push("Scent profile aligns with "+scent.toLowerCase());}
 if(occasion!=="Any occasion"&&f?.occasion.some(x=>x.toLowerCase()===occasion.toLowerCase())){score+=25;reasons.push("Profile lists "+occasion.toLowerCase());}
 if(budget>0){if(p.price<=budget){score+=12;reasons.push("Within your budget");}else score-=18;}
 if(p.stockQuantity!==undefined&&p.stockQuantity>0){score+=5;reasons.push("Currently in stock");}
 if(!reasons.length)reasons.push(f?.scentFamily?"Explore its "+f.scentFamily.toLowerCase()+" character":"A wider JAM catalogue suggestion");
 return {product:p,score,reasons};
}
export default function FragranceDiscoveryPage(){
 const {products,categories,loading,error}=useCatalogProducts();
 const [category,setCategory]=useState("All"),[objective,setObjective]=useState(""),[scent,setScent]=useState("Any scent"),[occasion,setOccasion]=useState("Any occasion"),[budget,setBudget]=useState(""),[showAll,setShowAll]=useState(false);
 const occasions=useMemo(()=>["Any occasion",...Array.from(new Set(products.flatMap(p=>p.fragranceProfile?.occasion??[])))],[products]);
 const ranked=useMemo(()=>products.filter(p=>category==="All"||p.category.toLowerCase()===category.toLowerCase()).map(p=>rankProduct(p,objective,scent,occasion,Number(budget)||0)).filter(x=>!x.product.demoListing&&x.product.stockQuantity!==0).sort((a,b)=>b.score-a.score||a.product.name.localeCompare(b.product.name)),[products,category,objective,scent,occasion,budget]);
 const hasPreferences=!!objective.trim()||scent!=="Any scent"||occasion!=="Any occasion"||!!budget;
 const results=showAll?ranked:ranked.slice(0,8);
 function reset(){setCategory("All");setObjective("");setScent("Any scent");setOccasion("Any occasion");setBudget("");setShowAll(false);}
 return <main className="app-shell inner-screen jam-discover-screen">
  <ScreenHeader title="JAM Discover"/>
  <section className="fragrance-discovery-hero jam-discover-hero"><p className="eyebrow"><Sparkles size={13}/> DISCOVER YOUR NEXT FAVOURITE</p><h1>Tell us what<br/><em>you’re looking for.</em></h1><p>Explore the complete JAM collection. Start with a goal, a preference or simply something you have in mind.</p><span className="fragrance-hero-orbit" aria-hidden="true"/></section>
  <section className="fragrance-filters jam-discover-controls" aria-label="Shopping preferences">
   <div className="fragrance-filter-heading"><div><p className="eyebrow">YOUR SHOPPING BRIEF</p><h2>What matters to you?</h2></div><SlidersHorizontal size={19}/></div>
   <label className="jam-discover-objective"><span>Describe what you want</span><div><Search size={17}/><input value={objective} onChange={e=>setObjective(e.target.value)} placeholder="e.g. a fresh everyday fragrance or an elegant gift"/></div></label>
   <div className="fragrance-filter-group"><span>Explore category</span><div className="fragrance-choice-rail">{categories.map(x=><button key={x} type="button" className={category===x?"active":""} aria-pressed={category===x} onClick={()=>setCategory(x)}>{x}</button>)}</div></div>
   <div className="fragrance-filter-group"><span>Fragrance character <small>· prioritised for scent discovery</small></span><div className="fragrance-choice-rail">{scentChoices.map(x=><button key={x} type="button" className={scent===x?"active":""} aria-pressed={scent===x} onClick={()=>setScent(x)}>{x}</button>)}</div></div>
   <div className="jam-discover-form-grid"><label><span>Occasion</span><select value={occasion} onChange={e=>setOccasion(e.target.value)}>{occasions.map(x=><option key={x}>{x}</option>)}</select></label><label><span>Budget (₦)</span><input inputMode="numeric" type="number" min="0" value={budget} onChange={e=>setBudget(e.target.value)} placeholder="Any budget"/></label></div>
   <button type="button" className="jam-discover-reset" onClick={reset}><RotateCcw size={14}/> Reset preferences</button>
  </section>
  <section className="fragrance-results"><div className="fragrance-results-heading"><div><p className="eyebrow">{hasPreferences?"MATCHED TO YOUR BRIEF":"THE JAM COLLECTION"}</p><h2>{ranked.length} {ranked.length===1?"suggestion":"suggestions"}</h2></div><span className="jam-discover-live"><CheckCircle2 size={13}/> Live catalogue</span></div>
   {loading&&!products.length?<p className="fragrance-empty">Loading the JAM collection…</p>:error&&!products.length?<p className="fragrance-empty">The collection is temporarily unavailable. Please try again shortly.</p>:results.length?<><div className="fragrance-result-grid">{results.map(({product:p,reasons})=><article className="fragrance-result-card" key={p.slug}><Link href={"/item/?slug="+encodeURIComponent(p.slug)} className="fragrance-result-image">{p.image&&<Image src={p.image} alt={p.name} fill sizes="(max-width:650px) 42vw, 240px"/>}</Link><div className="fragrance-result-copy"><p className="eyebrow">{p.fragranceProfile?.scentFamily||p.category}</p><h3>{p.name}</h3><p>{p.fragranceProfile?[...(p.fragranceProfile.topNotes??[]),...(p.fragranceProfile.heartNotes??[]),...(p.fragranceProfile.baseNotes??[])].join(" · "):p.type}</p><strong>{money(p.price)}</strong><ul className="jam-discover-reasons">{reasons.slice(0,2).map(reason=><li key={reason}>{reason}</li>)}</ul><Link href={"/item/?slug="+encodeURIComponent(p.slug)}>Explore product <ArrowUpRight size={14}/></Link></div></article>)}</div>{ranked.length>8&&<button className="jam-discover-more" type="button" onClick={()=>setShowAll(v=>!v)}>{showAll?"Show fewer suggestions":"See all "+ranked.length+" suggestions"}</button>}</>:<div className="fragrance-empty"><Sparkles size={22}/><h3>No exact matches yet.</h3><p>Try widening your preferences or clearing one filter. We only use product information available in the JAM catalogue.</p><button type="button" onClick={reset}>Clear preferences</button></div>}
  </section>
  <p className="jam-discover-disclaimer">Suggestions are based on verified catalogue details, your selected preferences and current stock information. Product attributes may be expanded as JAM's catalogue grows.</p>
  <div className="fragrance-discovery-foot"><Link href="/catalog/"><ArrowLeft size={15}/> Back to the collection</Link></div><AppNavigation/>
 </main>;
}
