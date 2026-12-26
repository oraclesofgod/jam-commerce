#!/usr/bin/env node
"use strict";

const path = require("node:path");

if (!process.env.PLAYWRIGHT_MODULE_PATH) {
  console.error("PLAYWRIGHT_MODULE_PATH is required.");
  process.exit(2);
}
const { webkit } = require(process.env.PLAYWRIGHT_MODULE_PATH);
const publishedUrl = process.argv[2];
if (!publishedUrl) {
  console.error("Usage: node scripts/verify-published-webkit.cjs <published-url>");
  process.exit(2);
}

const base = new URL(publishedUrl.endsWith("/") ? publishedUrl : publishedUrl + "/");
const basePath = base.pathname.replace(/\/$/, "");
const routes = [ "", "catalog/", "account/", "bag/", "favorites/", "diagnostics.html" ];
const failures = [];

(async () => {
  const browser = await webkit.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });

    for (const route of routes) {
      const target = new URL(route, base);
      const page = await context.newPage();
      const routeFailures = [];
      page.on("pageerror", (error) => routeFailures.push("uncaught page error: " + error.message));
      page.on("console", (message) => {
        if (message.type() === "error" && /hydration|server rendered html|text content does not match|error while hydrating/i.test(message.text())) {
          routeFailures.push("hydration error: " + message.text());
        }
      });
      page.on("response", (response) => {
        const request = response.request();
        const type = request.resourceType();
        if (["script", "stylesheet", "image", "font"].includes(type)
            && new URL(response.url()).origin === base.origin
            && response.status() >= 400) {
          routeFailures.push(type + " returned HTTP " + response.status() + ": " + response.url());
        }
      });
      page.on("requestfailed", (request) => {
        try {
          if (new URL(request.url()).origin === base.origin) {
            routeFailures.push(request.resourceType() + " request failed: " + request.url() + " (" + (request.failure()?.errorText || "unknown") + ")");
          }
        } catch {}
      });

      try {
        const response = await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: 45000 });
        if (!response || response.status() !== 200) {
          routeFailures.push("document returned " + (response ? response.status() : "no response"));
        }
        await page.waitForTimeout(1800);

        const bodyText = await page.locator("body").innerText().catch(() => "");
        if (bodyText.trim().length < 20) routeFailures.push("page body is empty or unexpectedly short");
        if (route === "diagnostics.html") {
          await page.waitForFunction(() => {
            const summary = document.querySelector("#summary")?.textContent || "";
            return !summary.includes("Waiting to run") && !summary.includes("Running checks");
          }, { timeout: 20000 });
          const reportText = await page.locator("#details").innerText().catch(() => "");
          if (!reportText.includes("diagnosticVersion") || !reportText.includes("environment")) {
            routeFailures.push("diagnostic page did not generate its structured report");
          }
        }

        const badLinks = await page.locator("a[href]").evaluateAll((anchors, prefix) => {
          return anchors.map((a) => a.getAttribute("href")).filter((href) => {
            if (!href || href.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(href)) return false;
            try {
              const u = new URL(href, window.location.href);
              return u.origin === window.location.origin
                && prefix
                && !u.pathname.startsWith(prefix + "/")
                && u.pathname !== prefix;
            } catch { return false; }
          });
        }, basePath);
        if (badLinks.length) routeFailures.push("internal links missing deployment base path: " + badLinks.slice(0, 8).join(", "));

        console.log((routeFailures.length ? "FAIL " : "PASS ") + target.pathname
          + " | HTTP " + (response ? response.status() : "none")
          + " | body chars " + bodyText.trim().length);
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
    console.error("\nWebKit smoke-test failures:");
    for (const failure of failures) console.error(" - " + failure);
    process.exitCode = 1;
  } else {
    console.log("\nAll published JAM WebKit mobile smoke tests passed.");
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
