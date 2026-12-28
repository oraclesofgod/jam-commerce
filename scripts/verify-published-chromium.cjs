#!/usr/bin/env node
"use strict";

if (!process.env.PLAYWRIGHT_MODULE_PATH) {
  console.error("PLAYWRIGHT_MODULE_PATH is required.");
  process.exit(2);
}
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH);
const publishedUrl = process.argv[2];
if (!publishedUrl) {
  console.error("Usage: node scripts/verify-published-chromium.cjs <published-url>");
  process.exit(2);
}
const base = new URL(publishedUrl.endsWith("/") ? publishedUrl : publishedUrl + "/");
const basePath = base.pathname.replace(/\/$/, "");
const routes = ["", "catalog/", "account/", "bag/", "favorites/", "diagnostics.html"];
const failures = [];

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 412, height: 915 },
      deviceScaleFactor: 2.625,
      isMobile: true,
      hasTouch: true,
      userAgent: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36",
    });
    for (const route of routes) {
      const target = new URL(route, base);
      const page = await context.newPage();
      const routeFailures = [];
      page.on("pageerror", error => routeFailures.push("uncaught page error: " + (error.stack || error.message)));
      page.on("console", message => {
        if (message.type() === "error") routeFailures.push("console error: " + message.text());
      });
      page.on("response", response => {
        const type = response.request().resourceType();
        if (["script", "stylesheet"].includes(type) && new URL(response.url()).origin === base.origin && response.status() >= 400)
          routeFailures.push(type + " returned HTTP " + response.status() + ": " + response.url());
      });
      try {
        const response = await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: 45000 });
        if (!response || response.status() !== 200) routeFailures.push("document returned " + (response ? response.status() : "no response"));
        await page.waitForTimeout(2500);
        const bodyText = await page.locator("body").innerText().catch(() => "");
        if (bodyText.trim().length < 20) routeFailures.push("page body is empty or unexpectedly short");
        if (route === "catalog/") {
          const title = await page.locator("h2").first().innerText().catch(() => "");
          if (!title) routeFailures.push("catalogue heading did not render");
        }
        console.log((routeFailures.length ? "FAIL " : "PASS ") + target.pathname + " | HTTP " + (response ? response.status() : "none") + " | body chars " + bodyText.trim().length);
      } catch (error) {
        routeFailures.push("navigation/test exception: " + error.message);
      }
      for (const failure of routeFailures) failures.push(target.pathname + ": " + failure);
      await page.close();
    }
    await context.close();
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error("\nChromium mobile smoke-test failures:");
    for (const failure of failures) console.error(" - " + failure);
    process.exitCode = 1;
  } else console.log("\nAll published JAM Chromium mobile smoke tests passed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
