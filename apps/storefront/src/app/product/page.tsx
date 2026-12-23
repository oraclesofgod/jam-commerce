import { Suspense } from "react";
import { ProductExperience } from "@/components/product-experience";

export const metadata = { title: "Product details" };

export default function ProductPage() {
  return (
    <Suspense fallback={<main className="product-detail"><p className="eyebrow">LOADING THE JAM EDIT…</p></main>}>
      <ProductExperience />
    </Suspense>
  );
}
