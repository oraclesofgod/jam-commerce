export type ProductCategory =
  | "designer-fragrance"
  | "arabian-fragrance"
  | "body-mist"
  | "watches"
  | "jewellery"
  | "bags"
  | "wallets"
  | "beauty"
  | "gift-sets";

export type ProductStatus = "draft" | "active" | "archived";

export interface ProductImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ProductVariant {
  id: string;
  label: string;
  sku: string;
  priceKobo: number;
  compareAtPriceKobo?: number;
  stockOnHand: number;
  stockReserved: number;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: ProductCategory;
  description: string;
  status: ProductStatus;
  featured: boolean;
  images: ProductImage[];
  variants: ProductVariant[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2,
});

/** All persisted prices use integer kobo to avoid floating-point money errors. */
export function formatNaira(priceKobo: number): string {
  if (!Number.isSafeInteger(priceKobo) || priceKobo < 0) {
    throw new RangeError("Price must be a non-negative integer amount in kobo.");
  }
  return nairaFormatter.format(priceKobo / 100);
}

export function getAvailableStock(variant: ProductVariant): number {
  return Math.max(0, variant.stockOnHand - variant.stockReserved);
}

/** Only verified catalogue entries belong here. No demo or placeholder products. */
export const catalogProducts: CatalogProduct[] = [];

export const storefrontCollections = [
  { number: "01", name: "The fragrance edit", detail: "Find a signature that stays with you.", anchor: "fragrance" },
  { number: "02", name: "Objects of desire", detail: "Finishing touches, thoughtfully chosen.", anchor: "accessories" },
  { number: "03", name: "The art of gifting", detail: "A little something, beautifully considered.", anchor: "gifting" },
] as const;
