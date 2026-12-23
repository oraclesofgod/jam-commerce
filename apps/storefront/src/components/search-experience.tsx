"use client";
import {useMemo,useState} from "react";
import {catalogProducts,formatNaira,getAvailableStock} from "@/lib/catalog";
import {AddToBagButton} from "@/components/add-to-bag-button";
const base=process.env.NEXT_PUBLIC_BASE_PATH||"";
export function SearchExperience(){
 const [query,setQuery]=useState("");
 const results=useMemo(()=>{const q=query.trim().toLowerCase();if(!q)return [];return catalogProducts.filter(p=>p.status==="active"&&(p.name.toLowerCase().includes(q)||p.brand.toLowerCase().includes(q)||p.tags.some(t=>t.toLowerCase().includes(q)))&&p.variants.some(v=>getAvailableStock(v)>0))},[query]);
 return <section className="search-experience"><label htmlFor="jam-search" className="eyebrow">WHAT ARE YOU LOOKING FOR?</label><div className="search-field"><input id="jam-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search fragrance, accessories, beauty..." autoComplete="off"/><span>⌕</span></div>
 {!query.trim()?<p className="search-hint">Search by product, brand or collection.</p>:results.length?<div className="product-grid">{results.map(p=>{const v=p.variants.find(x=>getAvailableStock(x)>0);const img=p.images[0];if(!v)return null;return <article className="product-card" key={p.id}><a className="product-card-link" href={`${base}/product/?slug=${encodeURIComponent(p.slug)}`}><div className="product-card-image" role={img?"img":undefined} aria-label={img?.alt} style={img?{backgroundImage:`url("${img.src}")`}:undefined}>{!img&&<span>IMAGE TO BE ADDED</span>}</div><div className="product-card-meta"><span>{p.brand}</span><span>{p.category.replaceAll("-"," ")}</span></div><h3>{p.name}</h3><p>{formatNaira(v.priceKobo)}</p></a><AddToBagButton productId={p.id} variantId={v.id}/></article>})}</div>:<div className="catalogue-empty"><span className="catalogue-empty-mark">J.</span><div><p className="eyebrow">NO MATCHES YET</p><h3>{catalogProducts.length?"No products match that search.":"Our catalogue is being prepared."}</h3><p>{catalogProducts.length?"Try another product name, brand or keyword.":"Search results will appear as verified products are added to the JAM catalogue."}</p></div></div>}
 </section>;
}
