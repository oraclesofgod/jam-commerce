"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { ArrowUpRight, Heart, ShoppingBag, UserRound } from "lucide-react";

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

    setIdentityReady(false);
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
            void Promise.resolve().then(() => createProfileAvatarUrl(supabase, sessionUser.user_metadata?.avatar_url))
              .then(url => { if (active && url) setAvatar(url); });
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
          void createProfileAvatarUrl(supabase, sessionUser.user_metadata?.avatar_url)
            .then(url => { if (active && url) setAvatar(url); });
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

  return (
    <main className="app-shell is-home-storefront">
      <header className="profile-header">
        <div className="profile-left">
          {signedIn ? <Link href="/profile/" className="avatar profile-avatar-link" aria-label="Your account">
            {avatar ? (
              <img src={avatar} alt="Your profile" className="avatar-image" />
            ) : (
              <UserRound size={20} />
            )}
          </Link> : identityReady ? <Link href="/account/" className="header-signin"><UserRound size={17}/> <span>Sign in</span></Link> : null}

          <div className="profile-identity" aria-live="polite">
            {identityReady && customerName ? (
              <>
                <p className="eyebrow">WELCOME BACK</p>
                <p className="profile-name">{`Hello, ${customerName}`}</p>
                <p className="profile-location">What would you love to find today?</p>
              </>
            ) : null}
          </div>
        </div>

        <div className="header-actions">
          <Link href="/" className="home-brand-logo" aria-label="JAM home"><BrandMark /></Link>

          <Link href="/bag/" className="icon-button header-bag" aria-label="Shopping bag">
            <ShoppingBag size={20} />
          </Link>
        </div>
      </header>

      {announcement ? <div className="jam-announcement">{announcement}</div> : null}

      <section className="campaign">
          <div className="campaign-copy">
            <span className="campaign-kicker">THE ART OF PRESENCE</span>
            <h1>
              {campaign.title}
              <br />
              <em>{campaign.emphasis}</em>
            </h1>
            <p>{campaign.copy}</p>
            <Link href={campaign.ctaUrl} className="campaign-cta">
              {campaign.ctaLabel}
              <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="campaign-art">
            <div className="campaign-glow" />
            <Image
              src="https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=90"
              alt="Luxury fragrance campaign"
              fill
              priority
              sizes="(max-width:600px) 55vw,300px"
              className="campaign-image"
            />
          </div>
      </section>

      <Link href="/catalog/" className="collection-ribbon" aria-label="Explore JAM collections">
        <span>THE JAM COLLECTIONS</span>
        <div className="collection-ribbon-window">
          <div className="collection-ribbon-track">
            <span>
              PERFUMES <i>·</i> BODY MISTS <i>·</i> WATCHES <i>·</i> BAGS <i>·</i> BEAUTY <i>·</i> GIFTING <i>·</i>
            </span>
            <span aria-hidden="true">
              PERFUMES <i>·</i> BODY MISTS <i>·</i> WATCHES <i>·</i> BAGS <i>·</i> BEAUTY <i>·</i> GIFTING <i>·</i>
            </span>
          </div>
        </div>
        <ArrowUpRight size={15} />
      </Link>

      <section className="section-block arrivals">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A CONSIDERED SELECTION</p>
            <h2>New arrivals</h2>
          </div>
          <Link href="/catalog/">
            View all <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="product-grid">
          {products.slice(0, 4).map((product) => (
            <article className="product-card" key={product.slug}>
              <Link
                href={`/item/?slug=${encodeURIComponent(product.slug)}`}
                className="product-photo"
              >
                {product.image ? (
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    loading="lazy"
                    sizes="(max-width:600px) 44vw,260px"
                  />
                ) : null}
                <span className="product-tag">{product.tag}</span>
              </Link>

              <button
                type="button"
                className={saved.includes(product.slug) ? "favorite saved" : "favorite"}
                onClick={() => toggleFavorite(product.slug)}
                aria-label={
                  saved.includes(product.slug)
                    ? `Remove ${product.name} from favourites`
                    : `Add ${product.name} to favourites`
                }
              >
                <Heart size={19} fill={saved.includes(product.slug) ? "currentColor" : "none"} />
              </button>

              <div className="product-meta">
                <div>
                  <Link
                    href={`/item/?slug=${encodeURIComponent(product.slug)}`}
                    className="product-name"
                  >
                    {product.name}
                  </Link>
                  <p>{product.type}</p>
                </div>
                <strong>{money(product.price)}</strong>
              </div>
            </article>
          ))}
        </div>
      </section>

      <ProductDiscoveryRail mode="favorites"/>
      <ProductDiscoveryRail mode="recent"/>

      <section className="brand-note">
        <span>JAM / THE EDIT</span>
        <p>
          Good taste is in the details.
          <br />
          <em>Make every day feel considered.</em>
        </p>
        <Link href="/catalog/">
          Discover the edit <ArrowUpRight size={15} />
        </Link>
      </section>

      <AppNavigation />
    </main>
  );
}
