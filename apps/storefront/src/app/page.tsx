import { SiteHeader } from "@/components/site-header";
import { storefrontCollections } from "@/lib/catalog";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const href = (path: string) => basePath + path;
const categories = [
  { label: "Fragrance", path: "/fragrance/", number: "01" },
  { label: "Accessories", path: "/accessories/", number: "02" },
  { label: "Beauty", path: "/beauty/", number: "03" },
  { label: "Gifting", path: "/gifting/", number: "04" },
];
const collectionPaths = ["/fragrance/", "/accessories/", "/gifting/"];
const collectionNotes = ["A signature, bottled.", "The details that make the look.", "Considered gifts, beautifully given."];

export default function HomePage() {
  return (
    <main className="jam-home-v2">
      <SiteHeader />
      <section className="jam-hero-v2" aria-labelledby="jam-hero-title">
        <div className="jam-hero-copy-v2">
          <span className="jam-eyebrow-v2"><i /> THE JAM EDITION · LAGOS</span>
          <h1 id="jam-hero-title">The art of<br /><em>being you.</em></h1>
          <p>Fragrance, accessories and everyday luxuries chosen to make the ordinary feel exceptional.</p>
          <div className="jam-hero-actions-v2">
            <a className="jam-button-v2" href={href("/fragrance/")}>Discover the collection <span>↗</span></a>
            <a className="jam-quiet-link-v2" href={href("/our-story/")}>Our point of view</a>
          </div>
          <div className="jam-hero-index-v2"><span>01 — 04</span><span>AN EXPRESSION OF EVERYDAY LUXURY</span></div>
        </div>
        <div className="jam-hero-image-v2" role="img" aria-label="Editorial still life of fragrance and fashion accessories in warm natural light">
          <div className="jam-image-topline-v2"><span>OBJECTS, WITH FEELING</span><span>JAM / 001</span></div>
          <div className="jam-image-caption-v2"><span>THE EVERYDAY, ELEVATED.</span><span>SCENT · FORM · FEELING</span></div>
        </div>
      </section>
      <section className="jam-category-v2" aria-label="Shop by category">
        <div className="jam-category-heading-v2"><span>FIND YOUR SOMETHING</span><span>01 / CATEGORIES</span></div>
        <div className="jam-category-grid-v2">
          {categories.map((category) => (
            <a href={href(category.path)} className="jam-category-link-v2" key={category.number}>
              <span>{category.number}</span><strong>{category.label}</strong><i>↗</i>
            </a>
          ))}
        </div>
      </section>
      <section className="jam-collections-v2" aria-labelledby="jam-collections-title">
        <div className="jam-section-head-v2">
          <div><span className="jam-eyebrow-v2"><i /> A WORLD OF DETAILS</span><h2 id="jam-collections-title">Made to <em>move</em> with you.</h2></div>
          <p>Little luxuries. A considered edit.<br />A more personal way to shop.</p>
        </div>
        <div className="jam-collection-grid-v2">
          {storefrontCollections.map((collection, index) => (
            <a className={index === 0 ? "jam-collection-card-v2 jam-collection-card-v2-1" : index === 1 ? "jam-collection-card-v2 jam-collection-card-v2-2" : "jam-collection-card-v2 jam-collection-card-v2-3"} href={href(collectionPaths[index])} key={collection.number}>
              <span className="jam-collection-number-v2">{collection.number} / THE EDIT</span>
              <span className="jam-collection-glyph-v2" aria-hidden="true">{index === 0 ? "S" : index === 1 ? "F" : "G"}</span>
              <span className="jam-collection-meta-v2"><strong>{collection.name}</strong><small>{collectionNotes[index]}</small></span>
              <span className="jam-collection-arrow-v2">↗</span>
            </a>
          ))}
        </div>
      </section>
      <section className="jam-note-v2">
        <span className="jam-eyebrow-v2"><i /> THE JAM POINT OF VIEW</span>
        <p>Luxury is not always more.<br /><em>Sometimes, it is simply more you.</em></p>
        <a href={href("/our-story/")}>Get to know us <span>↗</span></a>
      </section>
      <footer className="jam-footer-v2">
        <a className="jam-footer-mark-v2" href={href("/")}>JAM<span>.</span></a>
        <span>JOMI'S AURA & MART · LAGOS, NIGERIA</span>
        <a href={href("/our-story/")}>OUR STORY ↗</a>
        <small>AN EXPRESSION OF EVERYDAY LUXURY.</small>
      </footer>
    </main>
  );
}
