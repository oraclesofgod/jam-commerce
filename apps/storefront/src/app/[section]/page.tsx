import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";

const sections = {
  fragrance: {
    number: "01",
    eyebrow: "THE SCENT WARDROBE",
    title: "Fragrance,\nwith a point of view.",
    intro: "Discover the scent that says something about you. Explore the fragrance families and formats that make up the JAM fragrance edit.",
    note: "A signature is personal. Finding yours should be too.",
    links: [
      ["Designer fragrance", "Modern signatures and recognisable compositions."],
      ["Arabian fragrance", "Expressive blends with depth and character."],
      ["Body mists", "Lighter layers for everyday wear."],
    ],
  },
  accessories: {
    number: "02",
    eyebrow: "THE FINISHING TOUCH",
    title: "The details\nmake the look.",
    intro: "A considered edit of the finishing touches: pieces that bring personality, function and polish to the everyday.",
    note: "Small details. A distinct point of view.",
    links: [
      ["Watches", "Timepieces selected for everyday expression."],
      ["Jewellery", "Personal accents and considered details."],
      ["Bags & wallets", "Useful forms with a sense of style."],
    ],
  },
  beauty: {
    number: "03",
    eyebrow: "THE DAILY RITUAL",
    title: "Make room\nfor your ritual.",
    intro: "Explore the beauty and personal-care edit: everyday essentials chosen to make your routine feel more considered.",
    note: "The everyday, elevated by intention.",
    links: [
      ["Beauty essentials", "A considered starting point for your routine."],
      ["Personal care", "Everyday care, thoughtfully selected."],
      ["Body care", "The little rituals that make a difference."],
    ],
  },
  gifting: {
    number: "04",
    eyebrow: "THE ART OF GIVING",
    title: "A good gift\nsays it all.",
    intro: "Find thoughtful gifts for celebrations, milestones and the people who deserve something special.",
    note: "A little something, beautifully considered.",
    links: [
      ["Gift sets", "Thoughtful combinations for meaningful moments."],
      ["For someone special", "Personal finds worth giving."],
      ["Everyday treats", "Small gestures with lasting thought."],
    ],
  },
  "our-story": {
    number: "05",
    eyebrow: "THE JAM POINT OF VIEW",
    title: "Luxury is\npersonal.",
    intro: "Jomi’s Aura & Mart is built around a simple idea: the things you choose should feel like you. We bring together fragrance, accessories, beauty and gifting in one considered destination.",
    note: "An expression of everyday luxury. Made to be discovered.",
    links: [
      ["A considered selection", "A point of view shaped by character and detail."],
      ["Everyday expression", "Pieces that make personal style feel effortless."],
      ["Thoughtful gifting", "Finds for the people and moments worth celebrating."],
    ],
  },
} as const;

type SectionKey = keyof typeof sections;

export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const item = sections[section as SectionKey];
  return { title: item ? item.eyebrow : "Discover" };
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const item = sections[section as SectionKey];
  if (!item) return null;

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
  const homeHref = `${basePath}/`;

  return (
    <main className="section-page">
      <SiteHeader />
      <div className="section-page-top">
        <a className="section-back" href={homeHref}>← BACK TO JAM</a>
        <span>{item.number} / 05</span>
      </div>
      <section className="section-hero">
        <div className="section-hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> {item.eyebrow}</p>
          <h1>{item.title.split("\\n").map((line, index) => <span key={line + index}>{line}{index === 0 && <br />}</span>)}</h1>
          <p className="section-intro">{item.intro}</p>
          <p className="section-note">{item.note}</p>
        </div>
        <div className={`section-art section-art-${section}`} aria-hidden="true">
          <span className="section-art-index">{item.number}</span>
          <span className="section-art-word">{section === "our-story" ? "JAM." : section.toUpperCase()}</span>
          <span className="section-art-caption">JOMI&apos;S AURA & MART · LAGOS</span>
        </div>
      </section>
      <section className="section-discovery">
        <div className="section-discovery-heading">
          <div><p className="eyebrow">EXPLORE THE EDIT</p><h2>Find your <em>place to begin.</em></h2></div>
          <p>Thoughtfully organised.<br />Ready to be explored.</p>
        </div>
        <div className="section-link-grid">
          {item.links.map(([name, detail], index) => (
            <article className="section-link-card" key={name}>
              <span className="section-link-number">0{index + 1}</span>
              <div><h3>{name}</h3><p>{detail}</p></div>
              <span className="section-link-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
        <div className="catalogue-empty">
          <span className="catalogue-empty-mark" aria-hidden="true">J.</span>
          <div><p className="eyebrow">THE JAM CATALOGUE</p><h3>Product selection is being prepared.</h3><p>We’re setting up this collection for shopping. Product listings will appear here once verified catalogue items, images and prices are added.</p></div>
        </div>
      </section>
      <footer className="site-footer">
        <a className="footer-brand" href={homeHref}>JAM<span>.</span></a>
        <p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p>
        <a href={homeHref}>BACK TO HOME ↗</a>
        <p>AN EXPRESSION OF EVERYDAY LUXURY.</p>
      </footer>
    </main>
  );
}
