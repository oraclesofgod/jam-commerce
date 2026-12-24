import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const outputPath = resolve("src/lib/catalog-snapshot.json");
const publicOutputPath = resolve("public/catalog-snapshot.json");
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !publishableKey) {
  console.warn("Supabase build variables are absent; keeping the checked-in catalogue snapshot.");
  process.exit(0);
}

const headers = {
  apikey: publishableKey,
  Authorization: `Bearer ${publishableKey}`,
  Accept: "application/json",
};

const productQuery = new URLSearchParams({
  select: "id,sku,slug,name,short_description,description,price_kobo,stock_quantity,is_published,is_featured,archived_at,attributes,categories(name),product_images(external_url,storage_path,alt_text,sort_order,is_primary)",
  is_published: "eq.true",
  archived_at: "is.null",
  order: "is_featured.desc,created_at.desc",
});

async function readJson(url) {
  const response = await fetch(url, { headers, cache: "no-store" });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase catalogue request failed (${response.status}): ${detail.slice(0, 500)}`);
  }
  return response.json();
}

const [rows, categoryRows] = await Promise.all([
  readJson(`${supabaseUrl}/rest/v1/products?${productQuery}`),
  readJson(`${supabaseUrl}/rest/v1/categories?select=name&is_active=eq.true&order=sort_order.asc`),
]);

if (!Array.isArray(rows) || rows.length === 0) {
  throw new Error("Supabase returned zero published products. Refusing to build an empty JAM storefront snapshot.");
}

const products = rows.map((row) => {
  const images = [...(row.product_images ?? [])]
    .sort((a, b) =>
      Number(!!b.is_primary) - Number(!!a.is_primary) ||
      Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
    )
    .map((entry) => {
      if (entry.external_url) return entry.external_url;
      if (entry.storage_path && !entry.storage_path.startsWith("external/")) {
        const encodedPath = entry.storage_path.split("/").map(encodeURIComponent).join("/");
        return `${supabaseUrl}/storage/v1/object/public/jam-product-media/${encodedPath}`;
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
    tag: row.attributes?.demo_listing ? "Preview listing" : row.is_featured ? "Featured" : "JAM selection",
    category: category ?? "JAM collection",
    description: row.description ?? row.short_description ?? "",
    stockQuantity: Number(row.stock_quantity ?? 0),
    isPublished: !!row.is_published,
    isFeatured: !!row.is_featured,
    demoListing: row.attributes?.demo_listing === true,
  };
});

const snapshot = {
  products,
  categories: Array.isArray(categoryRows) && categoryRows.length
    ? categoryRows.map((row) => row.name)
    : ["Perfumes", "Body mists", "Watches", "Bags", "Beauty", "Gifting"],
  error: "",
  generatedAt: new Date().toISOString(),
};

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, JSON.stringify(snapshot, null, 2) + "\n");
console.log(`Embedded ${products.length} published JAM products into the static build.`);
