const collections = [
  { number: "01", name: "The fragrance edit", detail: "Find a signature that stays with you." },
  { number: "02", name: "Objects of desire", detail: "Finishing touches, thoughtfully chosen." },
  { number: "03", name: "The art of gifting", detail: "A little something, beautifully considered." },
];

export default function HomePage() {
  return (
    <main>
      <div className="announcement">
        <span>JOMI'S AURA & MART</span>
        <span>AN EXPRESSION OF EVERYDAY LUXURY</span>
        <span>MADE TO BE DISCOVERED</span>
      </div>

      <header className="site-header">
        <a className="wordmark" href="/" aria-label="JAM home">
          <span className="wordmark-main">JAM<span className="wordmark-period">.</span></span>
          <span className="wordmark-sub">JOMI'S AURA & MART</span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#fragrance">Fragrance</a>
          <a href="#accessories">Accessories</a>
          <a href="#gifting">Gifting</a>
          <a href="#story">Our world</a>
        </nav>
        <div className="header-actions">
          <button type="button" aria-label="Search">Search</button>
          <button type="button" aria-label="Shopping bag">Bag <span className="bag-count">0</span></button>
        </div>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> THE NEW LUXURY IS PERSONAL</p>
          <h1 id="hero-title">A world of<br /><em>beautiful</em> details.</h1>
          <p className="hero-description">
            Fragrance, accessories and little luxuries selected to make the everyday feel exceptional.
          </p>
          <a className="text-link" href="#collections">DISCOVER THE COLLECTION <span aria-hidden="true">↗</span></a>
        </div>
        <div className="hero-art" aria-label="Editorial still life placeholder for the JAM collection">
          <div className="art-orbit art-orbit-one" />
          <div className="art-orbit art-orbit-two" />
          <div className="art-plinth">
            <span className="plinth-label">JAM / Nº 01</span>
            <span className="plinth-shape" />
            <span className="plinth-base" />
          </div>
          <span className="art-caption">THE SIGNATURE EDIT<br />VOL. 01 — 2026</span>
          <span className="art-index">01 / 03</span>
        </div>
        <div className="hero-footer">
          <span>LAGOS, NIGERIA</span>
          <span>CURATED FOR THE WAY YOU FEEL</span>
          <a href="#collections" aria-label="Scroll to collections">SCROLL TO EXPLORE ↓</a>
        </div>
      </section>

      <section className="intro" id="story">
        <p className="eyebrow">A MORE PERSONAL KIND OF LUXURY</p>
        <p className="intro-statement">
          Not simply what you wear.<br />
          <span>How it makes you feel.</span>
        </p>
        <p className="intro-note">
          A considered world of fragrance and accessories, brought together for self-expression, discovery and the joy of giving.
        </p>
      </section>

      <section className="collections" id="collections">
        <div className="section-heading">
          <div>
            <p className="eyebrow">EXPLORE THE JAM WORLD</p>
            <h2>Find your <em>something.</em></h2>
          </div>
          <span className="section-aside">THOUGHTFULLY SELECTED<br />ALWAYS PERSONAL</span>
        </div>
        <div className="collection-grid">
          {collections.map((item) => (
            <a className="collection-card" href="#story" key={item.number}>
              <span className="collection-number">{item.number} / COLLECTION</span>
              <span className="collection-mark" aria-hidden="true">{item.number === "01" ? "✳" : item.number === "02" ? "◌" : "◇"}</span>
              <span className="collection-card-bottom">
                <span><strong>{item.name}</strong><small>{item.detail}</small></span>
                <span className="collection-arrow" aria-hidden="true">↗</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <footer className="site-footer" id="gifting">
        <a className="footer-brand" href="/">JAM<span>.</span></a>
        <p>JOMI'S AURA & MART — LAGOS, NIGERIA</p>
        <p>AN EXPRESSION OF EVERYDAY LUXURY.</p>
      </footer>
    </main>
  );
}
