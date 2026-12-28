"use client";

import Image from "next/image";
import Link from "next/link";
import {useMemo,useState} from "react";
import {ArrowLeft,ArrowUpRight,Gift,Sparkles} from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";
import {money} from "@/lib/products";
import {useCatalogProducts} from "@/lib/catalog";

const recipients=["Myself","Partner","Friend","Family","Colleague"];
const occasions=["Birthday","Anniversary","Thank you","Celebration","Just because"];
const budgets=[{label:"Any budget",value:0},{label:"Under ₦25k",value:25000},{label:"Under ₦50k",value:50000},{label:"Under ₦100k",value:100000},{label:"Under ₦200k",value:200000}];

export default function GiftConciergePage(){
 const {products,categories,loading,error}=useCatalogProducts();
 const [recipient,setRecipient]=useState("Friend");
 const [occasion,setOccasion]=useState("Birthday");
 const [budget,setBudget]=useState(50000);
 const [category,setCategory]=useState("All");
 const giftCategories=useMemo(()=>["All",...categories.filter(x=>x!=="All")],[categories]);
 const matches=useMemo(()=>products.filter(p=>(category==="All"||p.category===category)&&(budget===0||p.price<=budget)),[products,category,budget]);
 const maxPrice=Math.max(0,...products.map(p=>p.price));
 return <main className="app-shell inner-screen gift-concierge-screen">
  <ScreenHeader title="Gift concierge"/>
  <section className="gift-concierge-hero">
   <p className="eyebrow"><Gift size={14}/> THE JAM GIFT CONCIERGE</p>
   <h1>A thoughtful gift.<br/><em> beautifully found.</em></h1>
   <p>A little guidance, a considered edit. Tell us who you’re celebrating and we’ll narrow the JAM collection to pieces within your budget.</p>
   <span className="gift-hero-orbit" aria-hidden="true"/>
  </section>
  <section className="gift-guidance">
   <div className="gift-guidance-heading"><div><p className="eyebrow">LET’S FIND THE RIGHT THING</p><h2>Who is it for?</h2></div><Sparkles size={19}/></div>
   <div className="gift-filter-group"><span>Recipient</span><div className="gift-choice-rail">{recipients.map(x=><button type="button" key={x} className={recipient===x?"active":""} aria-pressed={recipient===x} onClick={()=>setRecipient(x)}>{x}</button>)}</div></div>
   <div className="gift-filter-group"><span>What’s the occasion?</span><div className="gift-choice-rail">{occasions.map(x=><button type="button" key={x} className={occasion===x?"active":""} aria-pressed={occasion===x} onClick={()=>setOccasion(x)}>{x}</button>)}</div></div>
   <div className="gift-filter-group"><span>Choose a budget</span><div className="gift-choice-rail gift-budget-rail">{budgets.map(x=><button type="button" key={x.value} className={budget===x.value?"active":""} aria-pressed={budget===x.value} onClick={()=>setBudget(x.value)}>{x.label}</button>)}</div></div>
   <div className="gift-filter-group"><span>Explore a collection</span><div className="gift-choice-rail">{giftCategories.map(x=><button type="button" key={x} className={category===x?"active":""} aria-pressed={category===x} onClick={()=>setCategory(x)}>{x}</button>)}</div></div>
  </section>
  <section className="gift-results">
   <div className="gift-results-heading"><div><p className="eyebrow">A CONSIDERED SHORTLIST FOR {recipient.toUpperCase()}</p><h2>{occasion}, thoughtfully.</h2><span>{matches.length} {matches.length===1?"piece":"pieces"} within your selection</span></div><button type="button" onClick={()=>{setRecipient("Friend");setOccasion("Birthday");setBudget(50000);setCategory("All");}}>Reset</button></div>
   {loading&&!products.length?<p className="gift-empty">Loading the JAM collection…</p>:error&&!products.length?<p className="gift-empty">The collection is temporarily unavailable. Please try again shortly.</p>:matches.length?<div className="gift-result-grid">{matches.map(p=><article className="gift-result-card" key={p.slug}><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`} className="gift-result-image">{p.image&&<Image src={p.image} alt={p.name} fill sizes="(max-width:650px) 42vw, 240px"/>}</Link><div className="gift-result-copy"><p className="eyebrow">{p.category}</p><h3>{p.name}</h3><p>{p.type}</p><strong>{money(p.price)}</strong><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`}>View gift <ArrowUpRight size={14}/></Link></div></article>)}</div>:<div className="gift-empty"><Gift size={23}/><h3>No pieces in this price range yet.</h3><p>Try a higher budget or explore another collection. We only show products currently in the JAM catalogue.</p><button type="button" onClick={()=>{setBudget(0);setCategory("All");}}>See the full collection <ArrowUpRight size={15}/></button></div>}
   <p className="gift-grounding-note">Your recipient and occasion help shape the experience. Product matches are based on the live catalogue, selected collection and budget—not guessed product attributes.</p>
  </section>
  <div className="gift-concierge-foot"><Link href="/catalog/"><ArrowLeft size={15}/> Back to the collection</Link></div>
  <AppNavigation/>
 </main>;
}
