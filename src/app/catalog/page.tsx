"use client";
import Image from "next/image";
import Link from "next/link";
import {useEffect,useMemo,useState} from "react";
import {Heart,Search,X,ArrowUpRight,SlidersHorizontal,Check,ChevronDown} from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";
import {money} from "@/lib/products";
import {useCatalogProducts} from "@/lib/catalog";

type SortMode="featured"|"price-low"|"price-high"|"name"|"name-desc";
const sortOptions:{value:SortMode;label:string;hint:string}[]=[{value:"featured",label:"Featured",hint:"Our considered edit"},{value:"price-low",label:"Price: low to high",hint:"Find a piece within reach"},{value:"price-high",label:"Price: high to low",hint:"Explore premium picks"},{value:"name",label:"Name: A–Z",hint:"Alphabetical order"},{value:"name-desc",label:"Name: Z–A",hint:"Reverse alphabetical order"}];

export default function CatalogPage(){
 const {products,categories,loading,error}=useCatalogProducts();
 const [category,setCategory]=useState("All");
 const [query,setQuery]=useState("");
 const [sort,setSort]=useState<SortMode>("featured");
 const [sortOpen,setSortOpen]=useState(false);
 const [saved,setSaved]=useState<string[]>([]);
 useEffect(()=>{
  const requested=new URLSearchParams(window.location.search).get("category");
  if(requested&&categories.includes(requested))setCategory(requested);
 },[categories]);
 useEffect(()=>{
  try{const parsed=JSON.parse(localStorage.getItem("jam-favorites")||"[]");setSaved(Array.isArray(parsed)?parsed.filter((x):x is string=>typeof x==="string"):[]);}catch{setSaved([]);}
 },[]);
 const visible=useMemo(()=>{
  const filtered=products.filter(p=>(category==="All"||p.category===category)&&(`${p.name} ${p.type} ${p.category} ${p.tag}`.toLowerCase().includes(query.trim().toLowerCase())));
  if(sort==="price-low")return [...filtered].sort((a,b)=>a.price-b.price);
  if(sort==="price-high")return [...filtered].sort((a,b)=>b.price-a.price);
  if(sort==="name")return [...filtered].sort((a,b)=>a.name.localeCompare(b.name));
  if(sort==="name-desc")return [...filtered].sort((a,b)=>b.name.localeCompare(a.name));
  return filtered;
 },[products,category,query,sort]);
 function toggle(slug:string){
  setSaved(old=>{const next=old.includes(slug)?old.filter(x=>x!==slug):[...old,slug];localStorage.setItem("jam-favorites",JSON.stringify(next));return next;});
 }
 function clearFilters(){setCategory("All");setQuery("");setSort("featured");}
 return <main className="app-shell inner-screen catalog-screen">
  <ScreenHeader title="Discover"/>
  <div className="catalog-intro"><p className="eyebrow">THE JAM COLLECTION</p><h2>Find your next<br/><em>favourite thing.</em></h2><p>Considered pieces for your everyday rituals.</p></div>
  <div className="catalog-search-wrap">
   <label className="search-field"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search fragrances, accessories…" aria-label="Search the JAM collection"/>{query&&<button type="button" onClick={()=>setQuery("")} aria-label="Clear search" className="search-clear"><X size={16}/></button>}</label>
  </div>
  <div className="catalog-filter-heading"><span className="eyebrow">BROWSE BY CATEGORY</span><span>{categories.length-1} edits</span></div>
  <div className="category-rail catalog-categories" role="group" aria-label="Filter by category">{categories.map(c=><button key={c} onClick={()=>setCategory(c)} aria-pressed={category===c} className={category===c?"category-pill active":"category-pill"}>{c}</button>)}</div>
  <div className="catalog-toolbar"><div className="catalog-count"><strong>{visible.length}</strong><span>{visible.length===1?"piece":"pieces"} <i>·</i> {category==="All"?"All collections":category}</span></div><button type="button" className="catalog-sort-trigger" onClick={()=>setSortOpen(true)} aria-haspopup="dialog" aria-expanded={sortOpen}><span className="catalog-sort-icon"><SlidersHorizontal size={16}/></span><span><small>SORT BY</small><strong>{sortOptions.find(o=>o.value===sort)?.label}</strong></span><ChevronDown size={16}/></button></div>
  {loading?<div className="catalog-loading" role="status" aria-live="polite"><span className="catalog-loading-mark"/><p>Loading the JAM collection…</p></div>:error?<div className="catalog-empty"><p className="eyebrow">COLLECTION TEMPORARILY UNAVAILABLE</p><h3>We’re reconnecting to the collection.</h3><p>{error}</p><button onClick={()=>window.location.reload()}>Try again <ArrowUpRight size={15}/></button></div>:visible.length>0?<div className="product-grid catalog-product-grid">{visible.map(p=><article className="product-card" key={p.slug}><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`} className="product-photo"><Image src={p.image} alt={p.name} fill sizes="(max-width:600px) 44vw, 260px"/><span className="product-tag">{p.tag}</span></Link><button className={saved.includes(p.slug)?"favorite saved":"favorite"} onClick={()=>toggle(p.slug)} aria-label={saved.includes(p.slug)?`Remove ${p.name} from favourites`:`Add ${p.name} to favourites`}><Heart size={19} fill={saved.includes(p.slug)?"currentColor":"none"}/></button><div className="product-meta"><div><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`} className="product-name">{p.name}</Link><p>{p.type}</p></div><strong>{money(p.price)}</strong></div></article>)}</div>:<div className="catalog-empty"><span className="catalog-empty-mark"><Search size={19}/></span><p className="eyebrow">NO MATCHES JUST YET</p><h3>Nothing in this edit.</h3><p>Try another search or explore a different collection.</p><button onClick={clearFilters}>Clear filters <ArrowUpRight size={15}/></button></div>}
  {sortOpen&&<div className="sort-sheet-backdrop" role="presentation" onClick={()=>setSortOpen(false)}><section className="sort-sheet" role="dialog" aria-modal="true" aria-labelledby="sort-sheet-title" onClick={e=>e.stopPropagation()}><div className="sort-sheet-grip"/><div className="sort-sheet-heading"><div><p className="eyebrow">REFINE YOUR EDIT</p><h2 id="sort-sheet-title">Sort collection</h2></div><button type="button" onClick={()=>setSortOpen(false)} aria-label="Close sorting options"><X size={20}/></button></div><div className="sort-options">{sortOptions.map(option=><button type="button" key={option.value} className={sort===option.value?"sort-option active":"sort-option"} onClick={()=>{setSort(option.value);setSortOpen(false);}}><span><strong>{option.label}</strong><small>{option.hint}</small></span>{sort===option.value&&<Check size={19}/>}</button>)}</div><button type="button" className="sort-reset" onClick={()=>setSort("featured")}>Reset to featured</button></section></div>}
  <AppNavigation/>
 </main>;
}
