"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { ArrowUpRight, Heart, ShoppingBag, UserRound, Gift, Search, ScanSearch, Gem, PackageCheck } from "lucide-react";

import AppNavigation from "@/components/app-navigation";
import BrandMark from "@/components/brand-mark";
import ProductDiscoveryRail, { saveFavorites } from "@/components/product-discovery-rail";
import { money } from "@/lib/products";
import { useCatalogProducts } from "@/lib/catalog";
import { readCustomerIdentity, saveCustomerIdentity } from "@/lib/customer-identity";
import { createProfileAvatarUrl, migrateLegacyProfileAvatar } from "@/lib/profile-avatar";

type Campaign = {
  title: string;
  emphasis: string;
  copy: string;
  ctaLabel: string;
  ctaUrl: string;
};

const STOREFRONT_CACHE_KEY = "jam-storefront-content-v1";

const DEFAULT_CAMPAIGN: Campaign = {
  title: "Find your",
  emphasis: "signature.",
  copy: "Scents that stay with you. Details that speak for you.",
  ctaLabel: "Explore collection",
  ctaUrl: "/catalog/",
};

function firstName(value: unknown): string {
  return typeof value === "string" ? value.trim().split(/\s+/)[0] ?? "" : "";
}

function safeCampaignUrl(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/catalog/";
}

export default function HomePage() {
  const { products } = useCatalogProducts();

  const [saved, setSaved] = useState<string[]>([]);
  const [avatar, setAvatar] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [identityReady, setIdentityReady] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [campaign, setCampaign] = useState<Campaign>(DEFAULT_CAMPAIGN);

  useLayoutEffect(() => {
    try {
      const cached = JSON.parse(localStorage.getItem(STOREFRONT_CACHE_KEY) || "null") as
        | { announcement?: unknown; campaign?: Partial<Campaign> }
        | null;
      if (typeof cached?.announcement === "string") setAnnouncement(cached.announcement);
      if (cached?.campaign && typeof cached.campaign.title === "string" && typeof cached.campaign.emphasis === "string" && typeof cached.campaign.copy === "string") {
        setCampaign({
          title: cached.campaign.title,
          emphasis: cached.campaign.emphasis,
          copy: cached.campaign.copy,
          ctaLabel: typeof cached.campaign.ctaLabel === "string" ? cached.campaign.ctaLabel : DEFAULT_CAMPAIGN.ctaLabel,
          ctaUrl: safeCampaignUrl(cached.campaign.ctaUrl),
        });
      }
    } catch {}

    try {
      const storedFavorites = JSON.parse(localStorage.getItem("jam-favorites") || "[]");
      setSaved(Array.isArray(storedFavorites) ? storedFavorites : []);
    } catch { setSaved([]); }

    // Paint the returning customer's cached identity immediately. This is
    // presentation-only; Supabase still validates the real session below.
    const cachedIdentity = readCustomerIdentity();
    if (cachedIdentity) {
      setSignedIn(true);
      setCustomerName(firstName(cachedIdentity.name));
      // Show the locally cached avatar preview immediately on repeat visits.
      setAvatar(cachedIdentity.avatarPreview || "");
      setIdentityReady(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let authSubscription: { unsubscribe: () => void } | null = null;

    async function loadCurrentStorefront() {
      try {
        const { getSupabaseBrowserClient } = await import("@/lib/supabase/client");
        const supabase = getSupabaseBrowserClient();
        const cachedIdentity = readCustomerIdentity();
        const { data: authState } = supabase.auth.onAuthStateChange((event, session) => {
          if (!active) return;
          const sessionUser = session?.user ?? null;
          // Keep cached presentation while Supabase restores a returning session.
          if (!sessionUser && cachedIdentity && event !== "SIGNED_OUT") return;
          saveCustomerIdentity(sessionUser);
          setSignedIn(Boolean(sessionUser));
          setCustomerName(sessionUser ? firstName(sessionUser.user_metadata?.full_name || sessionUser.user_metadata?.name || sessionUser.email) : "");
          if (sessionUser) {
            const cachedAvatar = readCustomerIdentity()?.avatarPreview || "";
            if (cachedAvatar) setAvatar(cachedAvatar);
            void (async () => {
              let avatarPath: unknown = sessionUser.user_metadata?.avatar_url;
              if (!avatarPath) {
                const { data: profile } = await supabase.from("customer_profiles")
                  .select("avatar_path").eq("id", sessionUser.id).maybeSingle();
                avatarPath = profile?.avatar_path;
              }
              const url = await createProfileAvatarUrl(supabase, avatarPath);
              if (active && url) setAvatar(url);
            })().catch(() => {});
          } else {
            setAvatar("");
          }
        });
        authSubscription = authState.subscription;

        // Resolve account presentation independently from storefront settings.
        // A slow settings query must never hold back the returning customer's identity.
        const sessionResult = await supabase.auth.getSession();
        if (!active) return;
        if (sessionResult.error) throw sessionResult.error;
        const sessionUser = sessionResult.data.session?.user ?? null;
        if (sessionUser) {
          saveCustomerIdentity(sessionUser);
          setSignedIn(true);
          setCustomerName(firstName(sessionUser.user_metadata?.full_name || sessionUser.user_metadata?.name || sessionUser.email));
          const cachedAvatar = readCustomerIdentity()?.avatarPreview || "";
          if (cachedAvatar) setAvatar(cachedAvatar);
          void (async () => {
            let avatarPath: unknown = sessionUser.user_metadata?.avatar_url;
            if (!avatarPath) {
              const { data: profile } = await supabase.from("customer_profiles")
                .select("avatar_path").eq("id", sessionUser.id).maybeSingle();
              avatarPath = profile?.avatar_path;
            }
            const url = await createProfileAvatarUrl(supabase, avatarPath);
            if (active && url) setAvatar(url);
          })().catch(() => {});
          void migrateLegacyProfileAvatar(sessionUser).then(async (updatedUser) => {
            if (!active) return;
            saveCustomerIdentity(updatedUser);
            const url = await createProfileAvatarUrl(supabase, updatedUser.user_metadata?.avatar_url);
            if (active) setAvatar(url);
          });
        }
        setIdentityReady(true);

        const { data: settings, error: settingsError } = await supabase
          .from("storefront_settings")
          .select("setting_key,setting_value")
          .in("setting_key", ["announcement_bar", "home_campaign"]);
        if (!active || settingsError) return;

        const settingsRows = settings ?? [];
        const announcementSetting = settingsRows.find((item) => item.setting_key === "announcement_bar")?.setting_value as
          | { text?: unknown }
          | null
          | undefined;
        const campaignSetting = settings.find((item) => item.setting_key === "home_campaign")?.setting_value as
          | Partial<{ title: string; emphasis: string; copy: string; cta_label: string; cta_url: string }>
          | null
          | undefined;

        const nextAnnouncement = typeof announcementSetting?.text === "string" ? announcementSetting.text : "";
        const nextCampaign: Campaign = campaignSetting
          ? {
              title: campaignSetting.title || DEFAULT_CAMPAIGN.title,
              emphasis: campaignSetting.emphasis || DEFAULT_CAMPAIGN.emphasis,
              copy: campaignSetting.copy || DEFAULT_CAMPAIGN.copy,
              ctaLabel: campaignSetting.cta_label || DEFAULT_CAMPAIGN.ctaLabel,
              ctaUrl: safeCampaignUrl(campaignSetting.cta_url),
            }
          : DEFAULT_CAMPAIGN;

        setAnnouncement(nextAnnouncement);
        setCampaign(nextCampaign);
        try {
          localStorage.setItem(STOREFRONT_CACHE_KEY, JSON.stringify({
            announcement: nextAnnouncement,
            campaign: nextCampaign,
          }));
        } catch {}
      } catch {
        // Preserve the last rendered/cached storefront content on network or
        // client errors; never replace it with a fallback during refresh.
      } finally {
        if (active) {
          setIdentityReady(true);
        }
      }
    }

    void loadCurrentStorefront();
    return () => {
      active = false;
      authSubscription?.unsubscribe();
    };
  }, []);

  function toggleFavorite(slug: string) {
    const next = saved.includes(slug)
      ? saved.filter((item) => item !== slug)
      : [...saved, slug];

    setSaved(next);
    try {
      saveFavorites(next);
    } catch {
      // The current page remains usable if browser storage is unavailable.
    }
  }

  const categoryHighlights = products
    .filter((product, index, all) => all.findIndex((item) => item.category === product.category) === index)
    .slice(0, 4);
  const featuredProducts = [...products].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)).slice(0, 6);

  return (
    <main className="app-shell is-home-storefront jam-editorial-home">
      <header className="editorial-header">
        <div className="editorial-header-left">
          {signedIn ? (
            <Link href="/profile/" className="editorial-avatar" aria-label="Your account">
              {avatar ? <img className="editorial-avatar-image screen-avatar-image" src={avatar} alt="Your profile" /> : <UserRound size={18} />}
            </Link>
          ) : identityReady ? (
            <Link href="/account/" className="editorial-account-link"><UserRound size={17}/><span>Sign in</span></Link>
          ) : <span className="editorial-account-placeholder" aria-hidden="true" />}
          {identityReady || customerName ? <div className="editorial-greeting" aria-live="polite">
            <span>{customerName ? "YOUR JAM SPACE" : "WELCOME TO JAM"}</span>
            <strong>{customerName ? `Hello, ${customerName}` : "A little more you."}</strong>
          </div> : <div className="editorial-greeting editorial-greeting-pending" aria-hidden="true" /> }
        </div>
        <Link href="/" className="editorial-wordmark" aria-label="JAM home"><BrandMark /></Link>
        <div className="editorial-header-actions">
          <Link href="/catalog/" aria-label="Search the collection"><Search size={19}/></Link>
          <Link href="/bag/" aria-label="Shopping bag"><ShoppingBag size={19}/></Link>
        </div>
      </header>
      {announcement ? <div className="editorial-announcement">{announcement}</div> : null}
      <section className="editorial-hero">
        <div className="editorial-hero-image">
          <Image src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1800&q=90" alt="An artful arrangement of luxury fragrance" fill priority sizes="(max-width:700px) 100vw, 68vw"/>
          <div className="editorial-hero-shade"/>
        </div>
        <div className="editorial-hero-content">
          <span className="editorial-overline">JOMI’S AURA & MART · THE NEW EDIT</span>
          <h1>{campaign.title}<br/><em>{campaign.emphasis}</em></h1>
          <p>{campaign.copy}</p>
          <div className="editorial-hero-actions">
            <Link href={campaign.ctaUrl} className="editorial-primary-cta">{campaign.ctaLabel}<ArrowUpRight size={17}/></Link>
            <Link href="/fragrance-discovery/" className="editorial-text-cta">Discover your scent <span>↗</span></Link>
          </div>
        </div>
        <div className="editorial-hero-index"><span>01</span><i/><span>THE ART OF EVERYDAY</span></div>
      </section>
      <section className="jam-experience-launcher" aria-label="JAM mini experiences">
        <div className="jam-experience-heading">
          <div><span>MORE THAN SHOPPING</span><h2>Your JAM <em>experiences.</em></h2></div>
          <span className="jam-experience-count">01 — 04</span>
        </div>
        <div className="jam-experience-grid">
          <Link href="/fragrance-discovery/" className="jam-experience-link jam-experience-match"><span className="jam-experience-icon"><ScanSearch size={25} strokeWidth={1.55}/></span><strong>JAM Match</strong></Link>
          <Link href="/gift-concierge/" className="jam-experience-link jam-experience-gift"><span className="jam-experience-icon"><Gift size={25} strokeWidth={1.55}/></span><strong>Gift Concierge</strong></Link>
          <Link href="/rewards/" className="jam-experience-link jam-experience-rewards"><span className="jam-experience-icon"><Gem size={25} strokeWidth={1.55}/></span><strong>JAM Rewards</strong></Link>
          <Link href="/orders/" className="jam-experience-link jam-experience-orders"><span className="jam-experience-icon"><PackageCheck size={25} strokeWidth={1.55}/></span><strong>Order Journey</strong></Link>
        </div>
      </section>
      <section className="editorial-intro">
        <p>MORE THAN A STORE. <span>A FEELING.</span></p>
        <h2>Find the pieces that<br/><em>feel like you.</em></h2>
        <span className="editorial-intro-copy">From the fragrance you become known for to the finishing touch you never leave without.</span>
      </section>
      <section className="editorial-categories">
        <div className="editorial-section-top">
          <div><span className="editorial-overline">EXPLORE YOUR WORLD</span><h2>Shop by <em>category</em></h2></div>
          <Link href="/catalog/">All collections <ArrowUpRight size={16}/></Link>
        </div>
        <div className="editorial-category-grid">
          {categoryHighlights.map((product, index) => (
            <Link href={`/catalog/?category=${encodeURIComponent(product.category)}`} className={`editorial-category-tile editorial-category-${index + 1}`} key={product.category}>
              <div className="editorial-category-image">{product.image ? <Image src={product.image} alt="" fill sizes="(max-width:700px) 48vw, 25vw"/> : null}</div>
              <div className="editorial-category-overlay"/>
              <div className="editorial-category-copy"><span>0{index + 1} / JAM COLLECTION</span><strong>{product.category}</strong><i>Explore <ArrowUpRight size={15}/></i></div>
            </Link>
          ))}
        </div>
      </section>
      <section className="editorial-concierge">
        <div className="editorial-concierge-copy">
          <span className="editorial-overline">A MORE PERSONAL DISCOVERY</span>
          <h2>There’s a scent<br/>that feels like <em>you.</em></h2>
          <p>Answer a few thoughtful questions. We’ll help you discover fragrances that fit your taste, mood and moments.</p>
          <Link href="/fragrance-discovery/" className="editorial-dark-cta">Meet your signature scent <ArrowUpRight size={17}/></Link>
        </div>
        <div className="editorial-concierge-art">
          <Image src="https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1000&q=90" alt="Sculptural perfume bottle" fill sizes="(max-width:700px) 100vw, 50vw"/>
          <span>THE FRAGRANCE<br/>DISCOVERY STUDIO</span>
        </div>
      </section>
      <section className="editorial-products">
        <div className="editorial-section-top">
          <div><span className="editorial-overline">SELECTED FOR YOU</span><h2>The <em>considered edit</em></h2></div>
          <Link href="/catalog/">Discover all <ArrowUpRight size={16}/></Link>
        </div>
        <div className="editorial-product-grid">
          {featuredProducts.map((product, index) => (
            <article className="editorial-product" key={product.slug}>
              <Link href={`/item/?slug=${encodeURIComponent(product.slug)}`} className="editorial-product-visual">
                {product.image ? <Image src={product.image} alt={product.name} fill loading={index < 2 ? "eager" : "lazy"} sizes="(max-width:700px) 45vw, 28vw"/> : <span>JAM</span>}
                <span className="editorial-product-number">NO. {String(index + 1).padStart(2,"0")}</span>
              </Link>
              <button type="button" className={saved.includes(product.slug) ? "editorial-save is-saved" : "editorial-save"} onClick={() => toggleFavorite(product.slug)} aria-label={saved.includes(product.slug) ? `Remove ${product.name} from favourites` : `Save ${product.name}`}><Heart size={17} fill={saved.includes(product.slug) ? "currentColor" : "none"}/></button>
              <div className="editorial-product-details">
                <div><Link href={`/item/?slug=${encodeURIComponent(product.slug)}`}>{product.name}</Link><span>{product.category}</span></div>
                <strong>{money(product.price)}</strong>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="editorial-gifting">
        <div className="editorial-gifting-image">
          <Image src="https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1400&q=90" alt="Thoughtfully wrapped gift" fill sizes="(max-width:700px) 100vw, 55vw"/>
        </div>
        <div className="editorial-gifting-copy">
          <span className="editorial-overline">MAKE IT MEAN SOMETHING</span>
          <h2>Good gifts.<br/><em>Great feelings.</em></h2>
          <p>Find something thoughtful for someone who deserves more than ordinary.</p>
          <Link href="/gift-concierge/" className="editorial-outline-cta"><Gift size={17}/> Explore the gift concierge <ArrowUpRight size={16}/></Link>
        </div>
      </section>
      <ProductDiscoveryRail mode="favorites"/>
      <ProductDiscoveryRail mode="recent"/>
      <footer className="editorial-footer">
        <BrandMark/>
        <p>Make every day feel considered.</p>
        <div><Link href="/catalog/">The collection</Link><Link href="/fragrance-discovery/">Fragrance studio</Link><Link href="/gift-concierge/">Gift concierge</Link></div>
        <span>JOMI’S AURA & MART · A LITTLE MORE YOU.</span>
      </footer>
      <AppNavigation />
    </main>
  );
}