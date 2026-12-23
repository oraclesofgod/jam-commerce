"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type BagLine = { productId: string; variantId: string; quantity: number };
type BagContextValue = {
  lines: BagLine[];
  hydrated: boolean;
  add: (productId: string, variantId: string) => void;
  setQuantity: (productId: string, variantId: string, quantity: number) => void;
  remove: (productId: string, variantId: string) => void;
  clear: () => void;
};

const STORAGE_KEY = "jam-shopping-bag-v1";
const BagContext = createContext<BagContextValue | null>(null);

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setLines(parsed.filter((line): line is BagLine =>
            line && typeof line.productId === "string" &&
            typeof line.variantId === "string" &&
            Number.isSafeInteger(line.quantity) && line.quantity > 0
          ));
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [hydrated, lines]);

  const add = useCallback((productId: string, variantId: string) => {
    setLines(current => {
      const found = current.find(line => line.productId === productId && line.variantId === variantId);
      if (found) return current.map(line => line === found ? { ...line, quantity: line.quantity + 1 } : line);
      return [...current, { productId, variantId, quantity: 1 }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, variantId: string, quantity: number) => {
    setLines(current => quantity < 1
      ? current.filter(line => line.productId !== productId || line.variantId !== variantId)
      : current.map(line => line.productId === productId && line.variantId === variantId ? { ...line, quantity } : line));
  }, []);

  const remove = useCallback((productId: string, variantId: string) => {
    setLines(current => current.filter(line => line.productId !== productId || line.variantId !== variantId));
  }, []);

  const clear = useCallback(() => setLines([]), []);
  const value = useMemo(() => ({ lines, hydrated, add, setQuantity, remove, clear }), [lines, hydrated, add, setQuantity, remove, clear]);

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag() {
  const context = useContext(BagContext);
  if (!context) throw new Error("useBag must be used within BagProvider");
  return context;
}
