"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ProductDetail from "@/app/product/[slug]/product-detail";

function CatalogueItemContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") ?? "";

  // useSearchParams tracks client-side query-string navigation, so selecting
  // another recommendation replaces the current product instead of reusing
  // the slug captured on the first mount.
  if (!slug) return null;
  return <ProductDetail key={slug} slug={slug} />;
}

export default function CatalogueItemPage() {
  return (
    <Suspense fallback={null}>
      <CatalogueItemContent />
    </Suspense>
  );
}
