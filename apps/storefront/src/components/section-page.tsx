import { SiteHeader } from "@/components/site-header";
import { AddToBagButton } from "@/components/add-to-bag-button";
import { catalogProducts, formatNaira, getAvailableStock } from "@/lib/catalog";
import { sectionContent, type SectionSlug } from "@/lib/sections";
const basePath=process.env.NEXT_PUBLIC_BASE_PATH||"";
const href=(path:string)=>`${basePath}${path}`;
export function SectionPage({section}:{section:SectionSlug}) {
 const item=sectionContent[section];
 const products=catalogProducts.filter(p=>p.status==="active"&&item.categories.includes(p.category)&&p.variants.some(v=>getAvailableStock(v)>0));
 return <main className="section-page"><SiteHeader/>
 <div className="section-page-top"><a className="section-back" href={href("/")}>← BACK TO JAM</a><span>{item.number} / 05</span></div>
 <section className="section-hero"><div className="section-hero-copy"><p className="eyebrow"><span className="eyebrow-line"/> {item.eyebrow}</p><h1>{item.title.split("|").map((line,i)=><span key={line+i}>{line}{i===0&&<br/>}</span>)}</h1><p className="section-intro">{item.intro}</p><p className="section-note">{item.note}</p></div>
 <div className={`section-art section-art-${section}`} aria-hidden="true"><span className="section-art-index">{item.number}</span><span className="section-art-word">{section==="our-story"?"JAM.":section.toUpperCase()}</span><span className="section-art-caption">JOMI&apos;S AURA & MART · LAGOS</span></div></section>
 {section!=="our-story"?<section className="section-discovery"><div className="section-discovery-heading"><div><p className="eyebrow">EXPLORE THE EDIT</p><h2>Find your <em>place to begin.</em></h2></div><p>THOUGHTFULLY ORGANISED.<br/>READY TO BE EXPLORED.</p></div>
 <div className="section-link-grid">{item.links.map(([name,detail],i)=><article className="section-link-card" key={name}><span className="section-link-number">0{i+1}</span><div><h3>{name}</h3><p>{detail}</p></div><span className="section-link-arrow">↗</span></article>)}</div>
 <div className="catalogue-heading"><div><p className="eyebrow">THE JAM CATALOGUE</p><h2>Selected <em>for you.</em></h2></div><span>{products.length.toString().padStart(2,"0")} ITEMS</span></div>
 {products.length?<div className="product-grid">{products.map(p=>{const v=p.variants.find(x=>getAvailableStock(x)>0);const img=p.images[0];if(!v)return null;return <article className="product-card" key={p.id}><a className="product-card-link" href={href(`/product/?slug=${encodeURIComponent(p.slug)}`)}><div className="product-card-image" role={img?"img":undefined} aria-label={img?.alt} style={img?{backgroundImage:`url("${img.src}")`}:undefined}>{!img&&<span>IMAGE TO BE ADDED</span>}{p.featured&&<span className="product-tag">THE JAM EDIT</span>}</div><div className="product-card-meta"><span>{p.brand}</span><span>{p.category.replaceAll("-"," ")}</span></div><h3>{p.name}</h3><p>{formatNaira(v.priceKobo)}</p></a><AddToBagButton productId={p.id} variantId={v.id}/></article>})}</div>:<div className="catalogue-empty"><span className="catalogue-empty-mark">J.</span><div><p className="eyebrow">A COLLECTION IN THE MAKING</p><h3>Good things are being selected.</h3><p>This collection is ready for its products. We’ll publish verified items here with their real images, details, prices and availability. No placeholder products.</p></div></div>}
 </section>:<section className="story-values">{item.links.map(([name,detail],i)=><article key={name}><span>0{i+1}</span><h2>{name}</h2><p>{detail}</p></article>)}<a className="button-primary" href={href("/fragrance/")}>Explore the collections <span>↗</span></a></section>}
 <footer className="site-footer"><a className="footer-brand" href={href("/")}>JAM<span>.</span></a><p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p><a href={href("/")}>BACK TO HOME ↗</a><p>AN EXPRESSION OF EVERYDAY LUXURY.</p></footer></main>;
}
