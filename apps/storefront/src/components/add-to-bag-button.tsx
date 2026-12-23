"use client";

import { useBag } from "@/components/bag-provider";

export function AddToBagButton({ productId, variantId }: { productId: string; variantId: string }) {
  const { add } = useBag();
  return (
    <button className="add-to-bag" type="button" onClick={() => add(productId, variantId)}>
      ADD TO BAG <span aria-hidden="true">+</span>
    </button>
  );
}
