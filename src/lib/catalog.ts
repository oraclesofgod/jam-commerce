"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { products as fallbackProducts, type Product } from "@/lib/products";
import buildCatalog from "@/lib/catalog-snapshot.json";

export type StoreProduct = Product & {
  id?: string;
  sku?: string | null;
  stockQuantity?: number;
  isPublished?: boolean;
  isFeatured?: boolean;
  images?: string[];
  demoListing?: boolean;
  fragranceProfile?: { scentFamily:string; topNotes:string[]; heartNotes:string[]; baseNotes:string[]; occasion:string[]; intensity:string };
};

type CatalogSnapshot = {
  products: StoreProduct[];
  categories: string[];
  error: string;
  generatedAt?: string;
};

const supabaseConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const defaultCategories = ["Perfumes", "Body mists", "Watches", "Bags", "Beauty", "Gifting"];
const persistedCatalogKey = "jam-catalog-snapshot-v1";
const buildSnapshot = buildCatalog as CatalogSnapshot;

function readPersistedCatalog(): CatalogSnapshot | null {
  try {
    const raw = localStorage.getItem(persistedCatalogKey);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<CatalogSnapshot>;
    if (!Array.isArray(value.products) || !Array.isArray(value.categories)) return null;
    if (value.products.length === 0) return null;
    return { products: value.products as StoreProduct[], categories: value.categories as string[], error: "", generatedAt: typeof value.generatedAt === "string" ? value.generatedAt : undefined };
  } catch { return null; }
}

function persistCatalog(snapshot: CatalogSnapshot) {
  if (!snapshot.products.length) return;
  try { localStorage.setItem(persistedCatalogKey, JSON.stringify({ products: snapshot.products, categories: snapshot.categories, error: "", generatedAt: snapshot.generatedAt ?? new Date().toISOString() })); } catch {}
}

let cachedSnapshot: CatalogSnapshot | null = buildSnapshot.products.length ? buildSnapshot : null;
let catalogRequest: Promise<CatalogSnapshot> | null = null;

async function fetchCatalog(): Promise<CatalogSnapshot> {
  if (!supabaseConfigured) {
    return { products: fallbackProducts, categories: defaultCategories, error: "" };
  }

  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("products")
    .select("id,sku,slug,name,short_description,description,price_kobo,stock_quantity,is_published,is_featured,archived_at,attributes,categories(name),product_images(external_url,storage_path,alt_text,sort_order,is_primary)")
    .eq("is_published", true)
    .is("archived_at", null)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw error;

  // Category navigation is useful, but a category query failure must never
  // erase otherwise valid product results.
  const categoryResult = await supabase
    .from("categories")
    .select("name")
    .eq("is_active", true)
    .order("sort_order");

  const mapped = (data ?? []).map((row: any) => {
    const images = [...(row.product_images ?? [])]
      .sort((a: any, b: any) =>
        Number(!!b.is_primary) - Number(!!a.is_primary) ||
        Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
      )
      .map((entry: any) => {
        if (entry.external_url) return entry.external_url;
        if (entry.storage_path && !entry.storage_path.startsWith("external/")) {
          return supabase.storage.from("jam-product-media").getPublicUrl(entry.storage_path).data.publicUrl;
        }
        return "";
      })
      .filter(Boolean);

    const category = Array.isArray(row.categories)
      ? row.categories[0]?.name
      : row.categories?.name;

    return {
      id: row.id,
      sku: row.sku,
      slug: row.slug,
      name: row.name,
      type: row.short_description ?? "JAM selection",
      price: Number(row.price_kobo) / 100,
      image: images[0] ?? "",
      images,
      tag: row.attributes?.demo_listing ? (category ?? "JAM selection") : row.is_featured ? "Featured" : "JAM selection",
      category: category ?? "JAM collection",
      description: row.description ?? row.short_description ?? "",
      stockQuantity: Number(row.stock_quantity ?? 0),
      isPublished: !!row.is_published,
      isFeatured: !!row.is_featured,
      demoListing: row.attributes?.demo_listing === true,
      fragranceProfile: (() => { const f = row.attributes?.fragrance_profile ?? {}; const list = (v: unknown) => typeof v === "string" ? v.split(",").map((s:string)=>s.trim()).filter(Boolean) : []; return { scentFamily: typeof f.scent_family === "string" ? f.scent_family : "", topNotes:list(f.top_notes), heartNotes:list(f.heart_notes), baseNotes:list(f.base_notes), occasion:list(f.occasion), intensity:typeof f.intensity === "string" ? f.intensity : "" }; })(),
    } as StoreProduct;
  });

  return {
    products: mapped,
    generatedAt: new Date().toISOString(),
    categories: categoryResult.error
      ? defaultCategories
      : (categoryResult.data ?? []).map((row: any) => row.name),
    error: "",
  };
}

export function useCatalogProducts() {
  const [snapshot, setSnapshot] = useState<CatalogSnapshot>(
    cachedSnapshot ?? {
      products: supabaseConfigured ? [] : fallbackProducts,
      categories: defaultCategories,
      error: "",
    }
  );
  const [loading, setLoading] = useState(!cachedSnapshot);

  // Restore the browser's last successful catalogue before the first paint.
  // This avoids a visible empty grid while the background Supabase refresh starts.
  useLayoutEffect(() => {
    const persisted = readPersistedCatalog();
    const builtAt = Date.parse(cachedSnapshot?.generatedAt ?? "") || 0;
    const persistedAt = Date.parse(persisted?.generatedAt ?? "") || 0;
    if (persisted && persisted.products.length > 0 && (!cachedSnapshot || persistedAt > builtAt)) cachedSnapshot = persisted;
    if (cachedSnapshot) {
      setSnapshot(cachedSnapshot);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (!catalogRequest) {
      catalogRequest = fetchCatalog()
        .then((result) => {
          const safeResult = result.products.length === 0 && cachedSnapshot?.products.length
            ? { ...cachedSnapshot, categories: result.categories, error: "" }
            : result;
          cachedSnapshot = safeResult;
          persistCatalog(safeResult);
          return safeResult;
        })
        .catch((cause: unknown) => {
          catalogRequest = null;
          throw cause;
        });
    }

    catalogRequest
      .then((result) => {
        if (active) setSnapshot(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setSnapshot(current => current.products.length ? current : {
            products: [],
            categories: defaultCategories,
            error: cause instanceof Error ? cause.message : "The JAM catalogue could not be loaded.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const categoryOptions = useMemo(() => ["All", ...snapshot.categories], [snapshot.categories]);

  return {
    products: snapshot.products,
    loading,
    source: supabaseConfigured ? (snapshot.error ? "unavailable" : "database") : "demo",
    error: snapshot.error,
    categories: categoryOptions,
  };
}

/** Call after a successful Control Room product/category mutation. */
export function invalidateCatalogCache() {
  cachedSnapshot = null;
  catalogRequest = null;
  try { localStorage.removeItem(persistedCatalogKey); } catch {}
}
