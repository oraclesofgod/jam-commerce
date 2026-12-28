"use client";
import Image from "next/image";
import Link from "next/link";
import {useEffect,useLayoutEffect,useMemo,useState} from "react";
import {useRouter} from "next/navigation";
import {Heart,Search,X,ArrowUpRight,Check,ChevronDown,Filter,ArrowUpDown} from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";
import {money} from "@/lib/products";
import {useCatalogProducts} from "@/lib/catalog";

type SortMode="shuffle"|"featured"|"price-low"|"price-high"|"name"|"name-desc";
const sortOptions:{value:SortMode;label:string;hint:string}[]=[
 {value:"shuffle",label:"Fresh mix",hint:"A new arrangement every visit"},
 {value:"featured",label:"Featured",hint:"Our considered edit"},
 {value:"price-low",label:"Price: low to high",hint:"Find a piece within reach"},
 {value:"price-high",label:"Price: high to low",hint:"Explore premium picks"},
 {value:"name",label:"Name: A–Z",hint:"Alphabetical order"},
 {value:"name-desc",label:"Name: Z–A",hint:"Reverse alphabetical order"}
];

export default function CatalogPage(){
 const router=useRouter();
 const {products,categories,loading,error}=useCatalogProducts();
 const [category,setCategory]=useState("All");
 const [query,setQuery]=useState("");
 const [sort,setSort]=useState<SortMode>("shuffle");
 const [shuffleOrder,setShuffleOrder]=useState<string[]>([]);
 const [sortOpen,setSortOpen]=useState(false);
 const [filtersOpen,setFiltersOpen]=useState(false);
 const [searchFocused,setSearchFocused]=useState(false);
 const [activeSuggestion,setActiveSuggestion]=useState(-1);
 const [inStockOnly,setInStockOnly]=useState(false);
 const [maxPrice,setMaxPrice]=useState(0);
 const [saved,setSaved]=useState<string[]>([]);

 useEffect(()=>{
  const requested=new URLSearchParams(window.location.search).get("category");
  if(requested&&categories.includes(requested))setCategory(requested);
 },[categories]);
 useLayoutEffect(()=>{
  try{const parsed:unknown=JSON.parse(localStorage.getItem("jam-favorites")||"[]");setSaved(Array.isArray(parsed)?parsed.filter((x):x is string=>typeof x==="string"):[]);}catch{setSaved([]);}
 },[]);
 useLayoutEffect(()=>{
  if(!products.length)return;
  const nextOrder=products.map(p=>p.slug);
  for(let i=nextOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[nextOrder[i],nextOrder[j]]=[nextOrder[j],nextOrder[i]];}
  setShuffleOrder(nextOrder);
 },[products]);

 const catalogueMax=Math.max(1000,...products.map(p=>p.price));
 const activeFilterCount=(inStockOnly?1:0)+(maxPrice>0&&maxPrice<catalogueMax?1:0);
 const suggestions=useMemo(()=>{
  const term=query.trim().toLowerCase();
  if(!term)return [];
  return products.filter(p=>`${p.name} ${p.type} ${p.category} ${p.tag} ${p.description} ${p.slug}`.toLowerCase().includes(term)).slice(0,5);
 },[products,query]);
 const visible=useMemo(()=>{
  const filtered=products.filter(p=>{
   const matchesCategory=category==="All"||p.category===category;
   const matchesSearch=`${p.name} ${p.type} ${p.category} ${p.tag} ${p.description} ${p.slug}`.toLowerCase().includes(query.trim().toLowerCase());
   const matchesStock=!inStockOnly||(typeof p.stockQuantity==="number"&&p.stockQuantity>0);
   const matchesPrice=maxPrice===0||p.price<=maxPrice;
   return matchesCategory&&matchesSearch&&matchesStock&&matchesPrice;
  });
  if(sort==="shuffle"&&shuffleOrder.length){const rank=new Map(shuffleOrder.map((slug,index)=>[slug,index]));return [...filtered].sort((a,b)=>(rank.get(a.slug)??0)-(rank.get(b.slug)??0));}
  if(sort==="price-low")return [...filtered].sort((a,b)=>a.price-b.price);
  if(sort==="price-high")return [...filtered].sort((a,b)=>b.price-a.price);
  if(sort==="name")return [...filtered].sort((a,b)=>a.name.localeCompare(b.name));
  if(sort==="name-desc")return [...filtered].sort((a,b)=>b.name.localeCompare(a.name));
  return filtered;
 },[products,category,query,sort,inStockOnly,maxPrice,shuffleOrder]);

 useEffect(()=>{
  const syncFavorites=()=>{
   try{const parsed:unknown=JSON.parse(localStorage.getItem("jam-favorites")||"[]");setSaved(Array.isArray(parsed)?parsed.filter((x):x is string=>typeof x==="string"):[]);}catch{setSaved([]);}
  };
  window.addEventListener("jam:favorites-updated",syncFavorites);
  window.addEventListener("storage",syncFavorites);
  return ()=>{window.removeEventListener("jam:favorites-updated",syncFavorites);window.removeEventListener("storage",syncFavorites);};
 },[]);
 function toggle(slug:string){
  setSaved(old=>{
   const next=old.includes(slug)?old.filter(x=>x!==slug):[...old,slug];
   localStorage.setItem("jam-favorites",JSON.stringify(next));
   window.dispatchEvent(new Event("jam:favorites-updated"));
   return next;
  });
 }
 function clearFilters(){setCategory("All");setQuery("");setSort("shuffle");setInStockOnly(false);setMaxPrice(0);}
 function openSuggestion(slug:string){setSearchFocused(false);router.push(`/item/?slug=${encodeURIComponent(slug)}`);}
 const formatCompact=(value:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0,notation:"compact"}).format(value);

 return <main className="app-shell inner-screen catalog-screen">
  <ScreenHeader title="Discover"/>
  <div className="catalog-intro"><p className="eyebrow">THE JAM COLLECTION</p><h2>Find your next<br/><em>favourite thing.</em></h2><p>Considered pieces for your everyday rituals.</p><Link className="discovery-entry-link" href="/fragrance-discovery/"><span><strong>Not sure what suits you?</strong><small>Find a fragrance by scent family and occasion</small></span><ArrowUpRight size={17}/></Link></div>

  <div className="catalog-search-wrap">
   <label className="search-field"><Search size={18}/><input value={query} onFocus={()=>setSearchFocused(true)} onBlur={()=>window.setTimeout(()=>setSearchFocused(false),140)} onChange={e=>{setQuery(e.target.value);setActiveSuggestion(-1);}} onKeyDown={e=>{if(e.key==="Escape"){setSearchFocused(false);setActiveSuggestion(-1);}else if(e.key==="ArrowDown"&&suggestions.length){e.preventDefault();setActiveSuggestion(index=>Math.min(index+1,suggestions.length-1));}else if(e.key==="ArrowUp"&&suggestions.length){e.preventDefault();setActiveSuggestion(index=>Math.max(index-1,0));}else if(e.key==="Enter"&&activeSuggestion>=0&&suggestions[activeSuggestion]){e.preventDefault();openSuggestion(suggestions[activeSuggestion].slug);}}} placeholder="Search fragrances, accessories…" aria-label="Search the JAM collection" aria-controls="jam-search-suggestions" aria-expanded={searchFocused&&suggestions.length>0} aria-activedescendant={activeSuggestion>=0?`jam-search-option-${activeSuggestion}`:undefined}/>{query&&<button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{setQuery("");setActiveSuggestion(-1);}} aria-label="Clear search" className="search-clear"><X size={16}/></button>}</label>
   {searchFocused&&query.trim()&&suggestions.length>0&&<div className="catalog-suggestions" id="jam-search-suggestions" role="listbox" aria-label="Search suggestions">{suggestions.map((p,index)=><button type="button" id={`jam-search-option-${index}`} role="option" aria-selected={activeSuggestion===index} className={activeSuggestion===index?"active":""} key={p.slug} onMouseDown={e=>e.preventDefault()} onMouseEnter={()=>setActiveSuggestion(index)} onClick={()=>openSuggestion(p.slug)}><span className="suggestion-icon"><Search size={14}/></span><span><strong>{p.name}</strong><small>{p.category} · {p.type}</small></span><ArrowUpRight size={15}/></button>)}</div>}
  </div>

  <div className="catalog-filter-heading"><span className="eyebrow">BROWSE BY CATEGORY</span><span>{categories.length-1} edits</span></div>
  <div className="category-rail catalog-categories" role="group" aria-label="Filter by category">{categories.map(c=><button key={c} onClick={()=>setCategory(c)} aria-pressed={category===c} className={category===c?"category-pill active":"category-pill"}>{c}</button>)}</div>

  <div className="catalog-toolbar">
   <div className="catalog-count"><strong>{visible.length}</strong><span>{visible.length===1?"piece":"pieces"} <i>·</i> {category==="All"?"All collections":category}</span></div>
   <div className="catalog-actions">
    <button type="button" className={activeFilterCount?"catalog-filter-trigger active":"catalog-filter-trigger"} onClick={()=>setFiltersOpen(true)} aria-haspopup="dialog" aria-expanded={filtersOpen}><Filter size={15}/><span>Filter</span>{activeFilterCount>0&&<b>{activeFilterCount}</b>}</button>
    <button type="button" className="catalog-sort-trigger" onClick={()=>setSortOpen(true)} aria-haspopup="dialog" aria-expanded={sortOpen}><span className="catalog-sort-icon"><ArrowUpDown size={15}/></span><span><small>SORT BY</small><strong>{sortOptions.find(o=>o.value===sort)?.label}</strong></span><ChevronDown size={15}/></button>
   </div>
  </div>
  {(activeFilterCount>0||query||category!=="All")&&<div className="catalog-active-filters"><span>Showing a refined selection</span><button type="button" onClick={clearFilters}>Clear all <X size={12}/></button></div>}

  {error&&!products.length?<div className="catalog-empty"><p className="eyebrow">COLLECTION TEMPORARILY UNAVAILABLE</p><h3>We’re reconnecting to the collection.</h3><p>{error}</p><button onClick={()=>window.location.reload()}>Try again <ArrowUpRight size={15}/></button></div>:visible.length>0?<div className="product-grid catalog-product-grid">{visible.map(p=><article className="product-card" key={p.slug}><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`} className="product-photo"><Image src={p.image} alt={p.name} fill sizes="(max-width:600px) 44vw, 260px"/><span className="product-tag">{p.tag}</span></Link><button className={saved.includes(p.slug)?"favorite saved":"favorite"} onClick={()=>toggle(p.slug)} aria-label={saved.includes(p.slug)?`Remove ${p.name} from favourites`:`Add ${p.name} to favourites`}><Heart size={19} fill={saved.includes(p.slug)?"currentColor":"none"}/></button><div className="product-meta"><div><Link href={`/item/?slug=${encodeURIComponent(p.slug)}`} className="product-name">{p.name}</Link><p>{p.type}</p></div><strong>{money(p.price)}</strong></div></article>)}</div>:loading?null:<div className="catalog-empty"><span className="catalog-empty-mark"><Search size={19}/></span><p className="eyebrow">NO MATCHES JUST YET</p><h3>Nothing in this edit.</h3><p>Try another search or adjust your filters.</p><button onClick={clearFilters}>Clear filters <ArrowUpRight size={15}/></button></div>}

  {sortOpen&&<div className="sort-sheet-backdrop" role="presentation" onClick={()=>setSortOpen(false)}><section className="sort-sheet" role="dialog" aria-modal="true" aria-labelledby="sort-sheet-title" onClick={e=>e.stopPropagation()}><div className="sort-sheet-grip"/><div className="sort-sheet-heading"><div><p className="eyebrow">REFINE YOUR EDIT</p><h2 id="sort-sheet-title">Sort collection</h2></div><button type="button" onClick={()=>setSortOpen(false)} aria-label="Close sorting options"><X size={20}/></button></div><div className="sort-options">{sortOptions.map(option=><button type="button" key={option.value} className={sort===option.value?"sort-option active":"sort-option"} onClick={()=>{setSort(option.value);setSortOpen(false);}}><span><strong>{option.label}</strong><small>{option.hint}</small></span>{sort===option.value&&<Check size={19}/>}</button>)}</div><button type="button" className="sort-reset" onClick={()=>setSort("featured")}>Reset to featured</button></section></div>}

  {filtersOpen&&<div className="sort-sheet-backdrop" role="presentation" onClick={()=>setFiltersOpen(false)}><section className="sort-sheet catalog-filter-sheet" role="dialog" aria-modal="true" aria-labelledby="filter-sheet-title" onClick={e=>e.stopPropagation()}><div className="sort-sheet-grip"/><div className="sort-sheet-heading"><div><p className="eyebrow">MAKE IT YOURS</p><h2 id="filter-sheet-title">Filter collection</h2></div><button type="button" onClick={()=>setFiltersOpen(false)} aria-label="Close filters"><X size={20}/></button></div><label className="stock-filter-row"><span><strong>Available now</strong><small>Only show products currently in stock</small></span><input type="checkbox" checked={inStockOnly} onChange={e=>setInStockOnly(e.target.checked)}/></label><div className="price-filter-block"><div><span><strong>Price range</strong><small>Set your maximum budget</small></span><b>{maxPrice===0?"Any price":formatCompact(maxPrice)}</b></div><input type="range" min={Math.min(...products.map(p=>p.price),0)} max={catalogueMax} step={1000} value={maxPrice===0?catalogueMax:maxPrice} onChange={e=>setMaxPrice(Number(e.target.value)>=catalogueMax?0:Number(e.target.value))} aria-label="Maximum product price"/><div className="price-filter-limits"><span>₦0</span><span>{formatCompact(catalogueMax)}</span></div></div><div className="filter-sheet-actions"><button type="button" className="filter-clear" onClick={()=>{setInStockOnly(false);setMaxPrice(0);}}>Reset</button><button type="button" className="filter-apply" onClick={()=>setFiltersOpen(false)}>Show {visible.length} {visible.length===1?"piece":"pieces"} <ArrowUpRight size={15}/></button></div></section></div>}
  <AppNavigation/>
 </main>;
}
