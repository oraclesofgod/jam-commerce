"use client";

import { useEffect, useState } from "react";
import ProductDetail from "@/app/product/[slug]/product-detail";

export default function CatalogueItemPage() {
  const [slug, setSlug] = useState("");

  useEffect(() => {
    setSlug(new URLSearchParams(window.location.search).get("slug") ?? "");
  }, []);

  // Static export cannot resolve query parameters on the server. Keep the
  // first client render free of temporary copy; mount the detail once known.
  if (!slug) return null;

  return <ProductDetail slug={slug} />;
}
