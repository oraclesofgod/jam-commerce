import { SiteHeader } from "@/components/site-header";
import { SearchExperience } from "@/components/search-experience";
export const metadata = { title: "Search" };
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export default function Page() {
  return (
    <main className="search-page-experience">
      <SiteHeader />
      <div className="search-page-breadcrumb"><a href={`${base}/`}>Home</a><span>/</span><span>Discover</span></div>
      <section className="search-page-intro">
        <p className="shop-overline">THE JAM FINDER · DISCOVER SOMETHING GOOD</p>
        <h1>Find your <em>something.</em></h1>
        <p>Search the JAM catalogue by product, brand or category.</p>
      </section>
      <SearchExperience />
      <footer className="shop-footer">
        <a className="shop-footer-wordmark" href={`${base}/`}>JAM<span>.</span></a>
        <p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p>
        <a href={`${base}/our-story/`}>OUR STORY ↗</a>
      </footer>
    </main>
  );
}
