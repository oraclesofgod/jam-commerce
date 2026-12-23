import { SiteHeader } from "@/components/site-header";
import { catalogProducts, formatNaira, getAvailableStock, storefrontCollections } from "@/lib/catalog";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const href = (path: string) => base + path;
const categories = [
  { name: "Fragrance", path: "/fragrance/", tone: "fragrance" },
  { name: "Accessories", path: "/accessories/", tone: "accessories" },
  { name: "Beauty", path: "/beauty/", tone: "beauty" },
  { name: "Gifting", path: "/gifting/", tone: "gifting" },
];
const featured = catalogProducts.filter(product => product.status === "active" && product.featured && product.variants.some(variant => getAvailableStock(variant) > 0)).slice(0, 8);

export default function HomePage() {
  return (
    <main className="jam-store-home">
      <SiteHeader />
      <div className="jam-home-content">
        <section className="jam-campaign-card" aria-label="JAM new collection">
          <div className="jam-campaign-copy">
            <span className="jam-mini-label">A MORE PERSONAL KIND OF LUXURY</span>
            <h1>Find your<br /><em>signature.</em></h1>
            <p>Discover fragrance, accessories and little luxuries that feel unmistakably you.</p>
            <a href={href("/fragrance/")} className="jam-pill-button">Explore collection <span>↗</span></a>
          </div>
          <div className="jam-campaign-photo" role="img" aria-label="Editorial still life of fragrance and fashion accessories" />
          <span className="jam-campaign-index">JAM / THE EDIT · 001</span>
        </section>

        <section className="jam-home-section jam-category-section">
          <div className="jam-section-title-row"><h2>Category</h2><a href={href("/search/")}>View all <span>↗</span></a></div>
          <div className="jam-category-chips">
            {categories.map((category, index) => <a className="jam-category-chip" href={href(category.path)} key={category.name}><span className={"jam-chip-dot jam-chip-" + category.tone} />{category.name}<i>↗</i></a>)}
          </div>
        </section>

        <section className="jam-home-section jam-arrivals-section">
          <div className="jam-section-title-row"><h2>New arrivals</h2><a href={href("/search/")}>View all <span>↗</span></a></div>
          {featured.length ? (
            <div className="jam-product-rail">
              {featured.map(product => {
                const variant = product.variants.find(item => getAvailableStock(item) > 0);
                const image = product.images[0];
                if (!variant) return null;
                return <a className="jam-product-tile" href={href("/product/?slug=" + encodeURIComponent(product.slug))} key={product.id}>
                  <div className="jam-product-tile-image" style={image ? { backgroundImage: "url(" + image.src + ")" } : undefined}>{product.featured && <span>JAM EDIT</span>}</div>
                  <div className="jam-product-tile-meta"><strong>{product.name}</strong><span>{formatNaira(variant.priceKobo)}</span></div>
                  <small>{product.brand}</small>
                </a>;
              })}
            </div>
          ) : (
            <div className="jam-arrivals-empty">
              <span className="jam-empty-orbit">J.</span>
              <div><strong>The first edit is being prepared.</strong><p>Verified products, real photography and confirmed prices will appear here. No placeholder products.</p></div>
              <a href={href("/our-story/")} aria-label="Learn about JAM">↗</a>
            </div>
          )}
        </section>

        <section className="jam-home-section jam-discover-section">
          <div className="jam-section-title-row"><h2>Explore the edit</h2><a href={href("/our-story/")}>Our story <span>↗</span></a></div>
          <div className="jam-discover-grid">
            <a href={href("/fragrance/")} className="jam-discover-card jam-discover-fragrance"><span>01 / SCENT</span><strong>The fragrance<br />wardrobe</strong><i>↗</i></a>
            <a href={href("/accessories/")} className="jam-discover-card jam-discover-accessories"><span>02 / DETAILS</span><strong>Objects of<br />expression</strong><i>↗</i></a>
            <a href={href("/gifting/")} className="jam-discover-card jam-discover-gifting"><span>03 / GESTURES</span><strong>The art of<br />giving</strong><i>↗</i></a>
          </div>
        </section>
        <footer className="jam-store-footer"><a href={href("/")}>JAM<span>.</span></a><p>JOMI'S AURA & MART · LAGOS, NIGERIA</p><a href={href("/our-story/")}>OUR STORY ↗</a></footer>
      </div>
    </main>
  );
}
