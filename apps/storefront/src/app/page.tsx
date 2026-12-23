import { SiteHeader } from "@/components/site-header";
import { storefrontCollections } from "@/lib/catalog";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const href = (path: string) => `${basePath}${path}`;

const categories = [
  { label: "Fragrance", path: "/fragrance/" },
  { label: "Body mists", path: "/fragrance/" },
  { label: "Watches", path: "/accessories/" },
  { label: "Jewellery", path: "/accessories/" },
  { label: "Bags", path: "/accessories/" },
  { label: "Beauty", path: "/beauty/" },
  { label: "Gift sets", path: "/gifting/" },
];

const collectionPaths = ["/fragrance/", "/accessories/", "/gifting/"];
const collectionKickers = ["SCENT & SENSIBILITY", "THE FINISHING TOUCH", "THOUGHTFUL BY DESIGN"];
const collectionDescriptions = [
  "Find a fragrance that feels like your signature.",
  "The considered details that complete your look.",
  "Make the moment feel a little more special.",
];

export default function HomePage() {
  return (
    <main className="shop-home">
      <SiteHeader />

      <section className="shop-welcome" aria-label="Welcome to JAM">
        <div className="shop-welcome-copy">
          <span className="shop-overline">A MORE PERSONAL KIND OF LUXURY</span>
          <h1>Find what<br /><em>feels like you.</em></h1>
          <p>Fragrance, accessories and little luxuries, thoughtfully brought together.</p>
          <a className="shop-pill-button" href={href("/fragrance/")}>Explore the collection <span aria-hidden="true">↗</span></a>
        </div>
        <div className="shop-campaign-art" aria-label="The JAM edit — scent, form and feeling">
          <span className="shop-campaign-label">THE JAM EDIT <i>01 / LAGOS</i></span>
          <div className="shop-campaign-shape shop-campaign-shape-one" />
          <div className="shop-campaign-shape shop-campaign-shape-two" />
          <div className="shop-campaign-type">AURA<span>.</span></div>
          <span className="shop-campaign-foot">SCENT · FORM · FEELING</span>
        </div>
      </section>

      <section className="shop-category-section" aria-labelledby="shop-category-title">
        <div className="shop-section-title">
          <h2 id="shop-category-title">Category</h2>
          <a href={href("/search/")}>View all <span aria-hidden="true">↗</span></a>
        </div>
        <div className="shop-category-rail">
          {categories.map((category) => (
            <a className="shop-category-chip" href={href(category.path)} key={category.label}>{category.label}</a>
          ))}
        </div>
      </section>

      <section className="shop-arrivals" aria-labelledby="shop-arrivals-title">
        <div className="shop-section-title">
          <div><span className="shop-overline">CURATED WITH INTENTION</span><h2 id="shop-arrivals-title">New arrivals</h2></div>
          <a href={href("/search/")}>View all <span aria-hidden="true">↗</span></a>
        </div>
        <div className="shop-arrivals-empty">
          <div className="shop-arrivals-mark" aria-hidden="true">J<span>.</span></div>
          <div><span className="shop-overline">THE NEXT GOOD THING</span><h3>Something worth discovering is on its way.</h3><p>Our first edit is being prepared. Verified products, real photography and accurate prices will appear here as soon as they are ready.</p></div>
          <a href={href("/our-story/")} aria-label="Discover the JAM story">↗</a>
        </div>
      </section>

      <section className="shop-edits" aria-labelledby="shop-edits-title">
        <div className="shop-section-title">
          <div><span className="shop-overline">A WORLD OF DETAILS</span><h2 id="shop-edits-title">Explore the edits</h2></div>
          <span className="shop-edits-note">THOUGHTFULLY SELECTED<br />FOR YOUR EVERYDAY</span>
        </div>
        <div className="shop-edit-grid">
          {storefrontCollections.map((collection, index) => (
            <a className={`shop-edit-card shop-edit-card-${index + 1}`} href={href(collectionPaths[index])} key={collection.number}>
              <span className="shop-edit-index">{collection.number} / THE EDIT</span>
              <span className="shop-edit-graphic" aria-hidden="true"><i>{index === 0 ? "S" : index === 1 ? "F" : "G"}</i></span>
              <span className="shop-edit-copy"><span className="shop-overline">{collectionKickers[index]}</span><strong>{collection.name}</strong><small>{collectionDescriptions[index]}</small></span>
              <span className="shop-edit-arrow" aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </section>

      <footer className="shop-footer">
        <a className="shop-footer-wordmark" href={href("/")}>JAM<span>.</span></a>
        <p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p>
        <a href={href("/our-story/")}>OUR STORY ↗</a>
        <small>AN EXPRESSION OF EVERYDAY LUXURY.</small>
      </footer>
    </main>
  );
}
