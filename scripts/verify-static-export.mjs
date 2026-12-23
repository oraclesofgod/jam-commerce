import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const output = join(process.cwd(), "apps/storefront", "out");
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const routes = [
  ["", "Home"],
  ["fragrance", "Fragrance"],
  ["accessories", "Accessories"],
  ["beauty", "Beauty"],
  ["gifting", "Gifting"],
  ["our-story", "Our story"],
  ["search", "Search"],
  ["bag", "Bag"],
  ["product", "Product details"],
];

assert.ok(existsSync(output), "Static export directory is missing.");
for (const [route, label] of routes) {
  const relative = route ? join(route, "index.html") : "index.html";
  const file = join(output, relative);
  assert.ok(existsSync(file), `Missing exported page: /${route}`);
  const html = readFileSync(file, "utf8");
  assert.ok(html.length > 1200, `${label} page output is unexpectedly small.`);
  assert.match(html, /JAM|Jomi/i, `${label} page is missing the JAM brand marker.`);
  if (basePath) {
    assert.ok(html.includes(basePath), `${label} page does not include the configured base path.`);
  }
  console.log(`✓ /${route || ""} — ${Math.round(html.length / 1024)} KB`);
}

const assets = join(output, "_next", "static");
assert.ok(existsSync(assets), "Next.js static assets are missing from the export.");
const assetFiles = readdirSync(assets, { recursive: true });
assert.ok(assetFiles.some((entry) => String(entry).endsWith(".css")), "No exported CSS bundle found.");
assert.ok(assetFiles.some((entry) => String(entry).endsWith(".js")), "No exported JavaScript bundle found.");

const htmlFiles = routes.map(([route]) => join(output, route ? join(route, "index.html") : "index.html"));
const totalBytes = htmlFiles.reduce((sum, file) => sum + statSync(file).size, 0);
console.log(`Static export verified: ${routes.length} routes, ${assetFiles.length} assets, ${Math.round(totalBytes / 1024)} KB HTML.`);
