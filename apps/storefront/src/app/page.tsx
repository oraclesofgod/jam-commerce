import { SiteHeader } from "@/components/site-header";
import { storefrontCollections as collections } from "@/lib/catalog";

const principles = [
  { number: "01", title: "Considered selection", detail: "Pieces chosen for character, quality and the details that make them yours." },
  { number: "02", title: "Everyday expression", detail: "Fragrance and accessories that make personal style feel effortless." },
  { number: "03", title: "Gifting, reimagined", detail: "Thoughtful finds for the people and moments worth celebrating." },
];

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const siteHref = (path: string) => `${basePath}${path}`;

const collectionRoutes = ["/fragrance/", "/accessories/", "/gifting/"];

export default function HomePage() {
  return (
    <main>
      <SiteHeader />
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> JOMI&apos;S AURA & MART · LAGOS</p>
          <h1 id="hero-title">The art of<br /><em>being</em> you.</h1>
          <p className="hero-description">A considered world of fragrance, accessories and personal luxuries. Find the details that feel unmistakably yours.</p>
          <div className="hero-actions">
            <a className="button-primary" href={siteHref("/fragrance/")}>Explore the collection <span aria-hidden="true">↗</span></a>
            <a className="text-link" href={siteHref("/our-story/")}>Discover our world</a>
          </div>
        </div>
        <div className="hero-stage hero-editorial-stage" aria-label="JAM editorial campaign panel">
          <div className="stage-topline"><span>THE PERSONAL EDIT</span><span>VOL. 01 / LAGOS</span></div>
          <div className="campaign-layout">
            <div className="campaign-vertical">A MORE PERSONAL KIND OF LUXURY</div>
            <div className="campaign-artwork">
              <div className="campaign-orbit campaign-orbit-one" />
              <div className="campaign-orbit campaign-orbit-two" />
              <div className="campaign-object"><span className="campaign-object-cap" /><span className="campaign-object-body"><i>J</i></span></div>
              <div className="campaign-shadow" />
              <span className="campaign-edition">THE AURA EDIT<br />NO. 001</span>
            </div>
            <div className="campaign-side-note"><span>SCENT</span><span>FORM</span><span>FEELING</span></div>
          </div>
          <div className="stage-bottomline"><span>JAM / EST. LAGOS</span><span>CURATED WITH INTENTION</span></div>
        </div>
        <div className="hero-meta"><span>FRAGRANCE · ACCESSORIES · BEAUTY · GIFTS</span><a href={siteHref("/fragrance/")}>START DISCOVERING ↗</a></div>
      </section>

      <section className="intro-band">
        <p className="eyebrow">MORE THAN THE THINGS YOU OWN</p>
        <h2>Luxury is personal.<br /><em>Make it yours.</em></h2>
        <p>From the scent you become known for to the finishing touch that completes a look, discover pieces chosen to express who you are.</p>
      </section>

      <section className="collections-section" aria-labelledby="collections-title">
        <div className="section-heading">
          <div><p className="eyebrow">THE JAM EDITS</p><h2 id="collections-title">Find your <em>something.</em></h2></div>
          <p className="section-aside">A WORLD OF DETAILS.<br />A POINT OF VIEW.</p>
        </div>
        <div className="collection-grid">
          {collections.map((item, index) => (
            <a className={`collection-card collection-card-${index + 1}`} href={siteHref(collectionRoutes[index])} key={item.number} aria-label={`Explore ${item.name}`}>
              <span className="collection-index">{item.number} / THE EDIT</span>
              <span className="collection-art" aria-hidden="true"><span>{index === 0 ? "SCENT" : index === 1 ? "FORM" : "GIVE"}</span></span>
              <span className="collection-card-bottom"><span><strong>{item.name}</strong><small>{item.detail}</small></span><span className="collection-arrow" aria-hidden="true">↗</span></span>
            </a>
          ))}
        </div>
        <div className="category-quicklinks" aria-label="Shop all categories">
          <a href={siteHref("/fragrance/")}>Fragrance <span>↗</span></a>
          <a href={siteHref("/accessories/")}>Accessories <span>↗</span></a>
          <a href={siteHref("/beauty/")}>Beauty <span>↗</span></a>
          <a href={siteHref("/gifting/")}>Gifting <span>↗</span></a>
        </div>
      </section>

      <section className="principles-section">
        <div className="principles-heading"><p className="eyebrow">THE JAM POINT OF VIEW</p><h2>Beautifully chosen.<br /><em>Never ordinary.</em></h2></div>
        <div className="principles-list">
          {principles.map((item) => (
            <article className="principle" key={item.number}>
              <span>{item.number}</span><div><h3>{item.title}</h3><p>{item.detail}</p></div><span className="principle-mark" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className="closing-panel">
        <p className="eyebrow">YOUR NEXT FAVOURITE IS WAITING</p><h2>Discover the<br /><em>details.</em></h2>
        <a className="button-light" href={siteHref("/fragrance/")}>Explore JAM <span aria-hidden="true">↗</span></a>
      </section>

      <footer className="site-footer">
        <a className="footer-brand" href={siteHref("/")}>JAM<span>.</span></a>
        <p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p>
        <a href={siteHref("/our-story/")}>OUR STORY ↗</a>
        <p>AN EXPRESSION OF EVERYDAY LUXURY.</p>
      </footer>
    </main>
  );
}
