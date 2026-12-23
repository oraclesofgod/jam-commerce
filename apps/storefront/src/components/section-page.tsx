import { SiteHeader } from "@/components/site-header";
import { AddToBagButton } from "@/components/add-to-bag-button";
import { catalogProducts, formatNaira, getAvailableStock } from "@/lib/catalog";
import { sectionContent, type SectionSlug } from "@/lib/sections";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const href = (path: string) => `${basePath}${path}`;

export function SectionPage({ section }: { section: SectionSlug }) {
  const item = sectionContent[section];
  const products = catalogProducts.filter(product =>
    product.status === "active" &&
    item.categories.includes(product.category) &&
    product.variants.some(variant => getAvailableStock(variant) > 0)
  );
  const isStory = section === "our-story";

  return (
    <main className={`collection-experience collection-${section}`}>
      <SiteHeader />
      <div className="collection-breadcrumb">
        <a href={href("/")}>Home</a><span>/</span><span>{isStory ? "Our story" : item.eyebrow.toLowerCase()}</span>
      </div>

      <section className="collection-hero">
        <div className="collection-hero-copy">
          <p className="shop-overline">{item.number} / 05 <span>·</span> {item.eyebrow}</p>
          <h1>{item.title.split("|").map((line, index) => <span key={line + index}>{line}{index === 0 && <br />}</span>)}</h1>
          <p className="collection-hero-intro">{item.intro}</p>
          <p className="collection-hero-note">{item.note}</p>
          {!isStory && <a className="collection-hero-link" href="#jam-catalogue">Explore this collection <span>↓</span></a>}
        </div>
        <div className={`collection-hero-art collection-hero-art-${section}`} aria-hidden="true">
          <span className="collection-hero-art-index">{item.number}</span>
          <span className="collection-hero-art-word">{section === "our-story" ? "JAM." : section.toUpperCase()}</span>
          <span className="collection-hero-art-caption">JOMI&apos;S AURA & MART · LAGOS</span>
        </div>
      </section>

      {isStory ? (
        <section className="collection-story-values">
          <div className="collection-section-heading"><p className="shop-overline">WHAT GUIDES US</p><h2>Good things, <em>considered.</em></h2></div>
          <div className="collection-feature-grid">{item.links.map(([name, detail], index) => (
            <article className="collection-feature-card" key={name}><span>0{index + 1}</span><h3>{name}</h3><p>{detail}</p></article>
          ))}</div>
          <a className="collection-hero-link" href={href("/fragrance/")}>Explore the collections <span>↗</span></a>
        </section>
      ) : (
        <section className="collection-shop" id="jam-catalogue">
          <div className="collection-shop-heading">
            <div><p className="shop-overline">THE JAM CATALOGUE</p><h2>Explore the <em>edit.</em></h2></div>
            <span>{String(products.length).padStart(2, "0")} {products.length === 1 ? "ITEM" : "ITEMS"}</span>
          </div>
          <div className="collection-feature-grid collection-category-notes">
            {item.links.map(([name, detail], index) => (
              <article className="collection-feature-card" key={name}><span>0{index + 1}</span><h3>{name}</h3><p>{detail}</p></article>
            ))}
          </div>

          {products.length > 0 ? (
            <div className="product-grid collection-product-grid">
              {products.map(product => {
                const variant = product.variants.find(candidate => getAvailableStock(candidate) > 0);
                const image = product.images[0];
                if (!variant) return null;
                return (
                  <article className="product-card" key={product.id}>
                    <a className="product-card-link" href={href(`/product/?slug=${encodeURIComponent(product.slug)}`)}>
                      <div className="product-card-image" role={image ? "img" : undefined} aria-label={image?.alt} style={image ? { backgroundImage: `url("${image.src}")` } : undefined}>
                        {!image && <span>IMAGE TO BE ADDED</span>}
                        {product.featured && <span className="product-tag">THE JAM EDIT</span>}
                      </div>
                      <div className="product-card-meta"><span>{product.brand}</span><span>{product.category.replaceAll("-", " ")}</span></div>
                      <h3>{product.name}</h3><p>{formatNaira(variant.priceKobo)}</p>
                    </a>
                    <AddToBagButton productId={product.id} variantId={variant.id} />
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="collection-empty-state">
              <div className="collection-empty-mark">J<span>.</span></div>
              <div><p className="shop-overline">A COLLECTION IN THE MAKING</p><h3>We&apos;re selecting what belongs here.</h3><p>Verified pieces will appear here with their actual photography, product information, prices and availability. We won&apos;t fill this space with sample listings.</p></div>
              <a href={href("/search/")} aria-label="Search the JAM catalogue">↗</a>
            </div>
          )}
        </section>
      )}

      <footer className="shop-footer collection-page-footer">
        <a className="shop-footer-wordmark" href={href("/")}>JAM<span>.</span></a>
        <p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p>
        <a href={href("/our-story/")}>OUR STORY ↗</a>
      </footer>
    </main>
  );
}
