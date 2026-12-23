import { SiteHeader } from "@/components/site-header";
import { AddToBagButton } from "@/components/add-to-bag-button";
import { catalogProducts, formatNaira, getAvailableStock } from "@/lib/catalog";
import { sectionContent, type SectionSlug } from "@/lib/sections";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const href = (path: string) => base + path;

const categoryPaths: Record<string, string> = {
  "designer-fragrance": "/fragrance/", "arabian-fragrance": "/fragrance/", "body-mist": "/fragrance/",
  watches: "/accessories/", jewellery: "/accessories/", bags: "/accessories/", wallets: "/accessories/",
  beauty: "/beauty/", "gift-sets": "/gifting/",
};

export function SectionPage({ section }: { section: SectionSlug }) {
  const item = sectionContent[section];
  const isStory = section === "our-story";
  const products = catalogProducts.filter(product => product.status === "active" && item.categories.includes(product.category) && product.variants.some(variant => getAvailableStock(variant) > 0));
  return (
    <main className="jam-catalog-page">
      <SiteHeader />
      <div className="jam-page-wrap">
        <div className="jam-page-breadcrumb"><a href={href("/")}>Home</a><span>›</span><span>{isStory ? "Our story" : item.eyebrow.toLowerCase()}</span></div>
        <section className={"jam-category-banner jam-category-banner-" + section}>
          <div><span className="jam-mini-label">{item.number} / 05 · {item.eyebrow}</span><h1>{item.title.split("|").map((line,index)=><span key={line+index}>{line}{index===0 && <br/>}</span>)}</h1><p>{item.intro}</p>{!isStory && <a className="jam-pill-button" href="#jam-products">Explore this category <span>↓</span></a>}</div>
          <div className="jam-category-banner-art" aria-hidden="true"><span>{isStory ? "JAM" : section.toUpperCase()}</span></div>
        </section>
        {isStory ? (
          <section className="jam-story-panel"><div className="jam-section-title-row"><h2>Our point of view</h2><span>THE JAM IDEA</span></div><p className="jam-story-statement">Luxury is personal.<br/><em>It should feel like you.</em></p><div className="jam-story-values">{item.links.map(([name,detail],index)=><article key={name}><span>0{index+1}</span><h3>{name}</h3><p>{detail}</p></article>)}</div><a className="jam-pill-button" href={href("/fragrance/")}>Explore the collections <span>↗</span></a></section>
        ) : (
          <section className="jam-category-products" id="jam-products">
            <div className="jam-section-title-row"><h2>Explore the collection</h2><span>{products.length} {products.length===1?"ITEM":"ITEMS"}</span></div>
            <div className="jam-subcategory-chips">{item.links.map(([name],index)=><span className="jam-category-chip" key={name}>{name}</span>)}</div>
            {products.length ? <div className="jam-product-grid">{products.map(product=>{const variant=product.variants.find(candidate=>getAvailableStock(candidate)>0);const image=product.images[0];if(!variant)return null;return <article className="jam-product-card" key={product.id}><a href={href("/product/?slug="+encodeURIComponent(product.slug))}><div className="jam-product-card-image" style={image?{backgroundImage:"url("+image.src+")"}:undefined}>{product.featured&&<span>JAM EDIT</span>}</div><div className="jam-product-card-info"><small>{product.brand}</small><strong>{product.name}</strong><b>{formatNaira(variant.priceKobo)}</b></div></a><AddToBagButton productId={product.id} variantId={variant.id}/></article>;})}</div> : <div className="jam-catalog-empty"><span>J.</span><div><strong>The collection is being curated.</strong><p>{item.note} Verified products and their real photography will appear here as the catalogue is released.</p></div><a href={href("/search/")}>Discover <i>↗</i></a></div>}
          </section>
        )}
        <footer className="jam-store-footer"><a href={href("/")}>JAM<span>.</span></a><p>JOMI'S AURA & MART · LAGOS, NIGERIA</p><a href={href("/our-story/")}>OUR STORY ↗</a></footer>
      </div>
    </main>
  );
}
