"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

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
const CHANGE_EVENT = "jam-shopping-bag-change";
const EMPTY_LINES: BagLine[] = [];
const BagContext = createContext<BagContextValue | null>(null);

let cachedRaw: string | null = null;
let cachedLines: BagLine[] = EMPTY_LINES;
let volatileLines: BagLine[] = EMPTY_LINES;

function parseLines(value: string | null): BagLine[] {
  if (!value) return EMPTY_LINES;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return EMPTY_LINES;
    return parsed.filter((line): line is BagLine =>
      line && typeof line.productId === "string" &&
      typeof line.variantId === "string" &&
      Number.isSafeInteger(line.quantity) && line.quantity > 0
    );
  } catch {
    return EMPTY_LINES;
  }
}

function getLinesSnapshot(): BagLine[] {
  if (typeof window === "undefined") return EMPTY_LINES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedLines;
    cachedRaw = raw;
    cachedLines = parseLines(raw);
    volatileLines = cachedLines;
    return cachedLines;
  } catch {
    return volatileLines;
  }
}

function getServerLinesSnapshot(): BagLine[] {
  return EMPTY_LINES;
}

function subscribe(listener: () => void) {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", listener);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
}

function getHydratedSnapshot() {
  return true;
}

function getServerHydratedSnapshot() {
  return false;
}

function writeLines(next: BagLine[]) {
  volatileLines = next;
  cachedLines = next;
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
  } catch {
    cachedRaw = null;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function updateLines(updater: (current: BagLine[]) => BagLine[]) {
  writeLines(updater(getLinesSnapshot()));
}

export function BagProvider({ children }: { children: React.ReactNode }) {
  const lines = useSyncExternalStore(subscribe, getLinesSnapshot, getServerLinesSnapshot);
  const hydrated = useSyncExternalStore(subscribe, getHydratedSnapshot, getServerHydratedSnapshot);

  const add = useCallback((productId: string, variantId: string) => {
    updateLines(current => {
      const found = current.find(line => line.productId === productId && line.variantId === variantId);
      if (found) return current.map(line => line === found ? { ...line, quantity: line.quantity + 1 } : line);
      return [...current, { productId, variantId, quantity: 1 }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, variantId: string, quantity: number) => {
    updateLines(current => quantity < 1
      ? current.filter(line => line.productId !== productId || line.variantId !== variantId)
      : current.map(line => line.productId === productId && line.variantId === variantId ? { ...line, quantity } : line));
  }, []);

  const remove = useCallback((productId: string, variantId: string) => {
    updateLines(current => current.filter(line => line.productId !== productId || line.variantId !== variantId));
  }, []);

  const clear = useCallback(() => writeLines([]), []);
  const value = useMemo(() => ({ lines, hydrated, add, setQuantity, remove, clear }), [lines, hydrated, add, setQuantity, remove, clear]);

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag() {
  const context = useContext(BagContext);
  if (!context) throw new Error("useBag must be used within BagProvider");
  return context;
}
