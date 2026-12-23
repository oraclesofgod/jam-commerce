import { catalogProducts, formatNaira, getAvailableStock } from "@/lib/catalog";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const href = (path: string) => base + path;
const categories = [
  { name: "Fragrance", path: "/fragrance/", icon: "◌", tone: "fragrance" },
  { name: "Body", path: "/fragrance/", icon: "◌", tone: "fragrance" },
  { name: "Accessories", path: "/accessories/", icon: "◇", tone: "accessories" },
  { name: "Beauty", path: "/beauty/", icon: "✳", tone: "beauty" },
  { name: "Gifts", path: "/gifting/", icon: "⌑", tone: "gifting" },
];
const featured = catalogProducts.filter(product => product.status === "active" && product.featured && product.variants.some(variant => getAvailableStock(variant) > 0)).slice(0, 8);

export default function HomePage() {
  return (
    <main className="jam-app-home">
      <header className="jam-profile-header">
        <a className="jam-profile-identity" href={href("/")} aria-label="JAM home">
          <span className="jam-profile-avatar">J<span>.</span></span>
          <span><strong>Jomi's Aura & Mart</strong><small>Lagos, Nigeria</small></span>
        </a>
        <details className="jam-notification">
          <summary aria-label="JAM updates"><span>♧</span></summary>
          <div className="jam-notification-popover"><strong>You're all caught up.</strong><p>New collections and verified product arrivals will appear here.</p></div>
        </details>
      </header>

      <div className="jam-app-screen">
        <section className="jam-reference-hero" aria-label="JAM featured collection">
          <div className="jam-reference-hero-copy">
            <span className="jam-reference-eyebrow">THE JAM EDIT · 01</span>
            <h1>New Collection</h1>
            <p>Discover the new collection of fragrances, accessories and everyday essentials.</p>
            <a href={href("/fragrance/")} className="jam-reference-hero-action">Explore</a>
          </div>
          <span className="jam-reference-hero-mark">JAM / 001</span>
        </section>

        <section className="jam-reference-section jam-reference-category">
          <div className="jam-reference-heading"><h2>Category</h2><a href={href("/search/")}>View all <span>↗</span></a></div>
          <div className="jam-reference-category-rail">
            {categories.map(category => <a className="jam-reference-category-chip" href={href(category.path)} key={category.name}><span className={"jam-reference-category-icon "+category.tone}>{category.icon}</span>{category.name}</a>)}
          </div>
        </section>

        <section className="jam-reference-section jam-reference-arrivals">
          <div className="jam-reference-heading"><h2>New arrival</h2><a href={href("/search/")}>View all <span>↗</span></a></div>
          {featured.length ? (
            <div className="jam-reference-product-rail">
              {featured.map(product => {
                const variant = product.variants.find(item => getAvailableStock(item) > 0);
                const image = product.images[0];
                if (!variant) return null;
                return <a className="jam-reference-product" href={href("/product/?slug="+encodeURIComponent(product.slug))} key={product.id}>
                  <div className="jam-reference-product-photo" style={image ? {backgroundImage:"url("+image.src+")"} : undefined}><span className="jam-reference-heart" aria-hidden="true">♡</span></div>
                  <div className="jam-reference-product-meta"><strong>{product.name}</strong><b>{formatNaira(variant.priceKobo)}</b></div>
                  <small>{product.brand}</small>
                </a>;
              })}
            </div>
          ) : (
            <div className="jam-reference-product-rail jam-reference-editorial-products">
              <a className="jam-reference-product" href={href("/fragrance/")}>
                <div className="jam-reference-product-photo jam-reference-fragrance-photo"><span className="jam-reference-heart" aria-hidden="true">♡</span></div>
                <div className="jam-reference-product-meta"><strong>Fragrance edit</strong><b>Explore ↗</b></div>
              </a>
              <a className="jam-reference-product" href={href("/beauty/")}>
                <div className="jam-reference-product-photo jam-reference-beauty-photo"><span className="jam-reference-heart" aria-hidden="true">♡</span></div>
                <div className="jam-reference-product-meta"><strong>Beauty essentials</strong><b>Explore ↗</b></div>
              </a>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
