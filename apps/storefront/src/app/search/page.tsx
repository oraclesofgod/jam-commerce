import {SiteHeader} from "@/components/site-header";
import {SearchExperience} from "@/components/search-experience";
export const metadata={title:"Search"};
const base=process.env.NEXT_PUBLIC_BASE_PATH||"";
export default function Page(){return <main><SiteHeader/><section className="utility-page"><a className="section-back" href={`${base}/`}>← BACK TO JAM</a><p className="eyebrow">THE JAM FINDER</p><h1>Find your <em>something.</em></h1><p className="utility-intro">A little searching can lead to a lot of discovery.</p><SearchExperience/></section><footer className="site-footer"><a className="footer-brand" href={`${base}/`}>JAM<span>.</span></a><p>JOMI&apos;S AURA & MART · LAGOS, NIGERIA</p><a href={`${base}/`}>BACK TO HOME ↗</a><p>AN EXPRESSION OF EVERYDAY LUXURY.</p></footer></main>;}
