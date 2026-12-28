import type { Metadata, Viewport } from "next";
import { PwaProvider } from "@/components/pwa-provider";
import FirstVisitWelcome from "@/components/first-visit-welcome";
import PostSignupInstallPrompt from "@/components/post-signup-install-prompt";
import "./globals.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const metadata: Metadata = {
  title: "JAM — Jomi's Aura & Mart",
  description: "Discover your signature scent and everyday essentials.",
  manifest: `${basePath}/manifest.webmanifest`,
  icons: { icon: [{ url: `${basePath}/favicon.svg`, type: "image/svg+xml" }], apple: [{ url: `${basePath}/apple-touch-icon.svg`, type: "image/svg+xml" }] },
  appleWebApp: { capable: true, title: "JAM", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#17232C", width: "device-width", initialScale: 1, viewportFit: "cover" };

// Runs in the document head, independently of React/Next hydration. It can therefore
// report client-side startup failures even when the storefront UI never mounts.
const failureDiagnostics = String.raw`
(function () {
  if (window.__JAM_DIAGNOSTICS_INSTALLED__) return;
  window.__JAM_DIAGNOSTICS_INSTALLED__ = true;
  var issues = [];
  var warnings = [];
  var shown = false;
  var firstFailureAt = null;
  function addIssue(type, message, detail) {
    var item = { type: type, message: String(message || "Unknown failure"), detail: detail || null, at: new Date().toISOString() };
    issues.push(item);
    if (!firstFailureAt) firstFailureAt = item.at;
    showPopup();
  }
  function addWarning(type, message, detail) {
    warnings.push({ type: type, message: String(message || "Non-fatal issue"), detail: detail || null, at: new Date().toISOString() });
  }
  function environment() {
    var n = navigator;
    var c = n.connection || n.mozConnection || n.webkitConnection || {};
    return {
      url: location.href, userAgent: n.userAgent, platform: n.platform || "Not reported",
      language: n.language, online: n.onLine, viewport: innerWidth + "x" + innerHeight,
      screen: screen.width + "x" + screen.height, pixelRatio: devicePixelRatio,
      touchPoints: n.maxTouchPoints || 0, hardwareConcurrency: n.hardwareConcurrency || "Not reported",
      deviceMemoryGB: n.deviceMemory || "Not reported",
      connectionType: c.effectiveType || c.type || "Not reported",
      secureContext: window.isSecureContext, cookieEnabled: n.cookieEnabled
    };
  }
  function showPopup() {
    if (shown) return;
    shown = true;
    function mount() {
      if (!document.body || document.getElementById("jam-failure-diagnostic")) return;
      var root = document.createElement("div");
      root.id = "jam-failure-diagnostic";
      root.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(15,22,28,.72);backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);display:flex;align-items:center;justify-content:center;padding:16px;font:14px/1.5 -apple-system,BlinkMacSystemFont, sans-serif;color:#17232c";
      root.innerHTML = '<section style="width:min(100%,560px);max-height:92dvh;overflow:auto;background:#fbfaf7;border:1px solid #e7e4df;border-radius:22px;padding:22px;box-shadow:0 24px 80px #0005"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b style="letter-spacing:.16em;font-size:12px">JAM / RECOVERY</b><span style="font-size:10px;border:1px solid #dedbd5;border-radius:99px;padding:5px 9px">AUTOMATIC DIAGNOSTICS</span></div><h2 style="font-size:25px;line-height:1.15;letter-spacing:-.04em;margin:20px 0 8px">JAM could not start correctly</h2><p style="color:#66717a;margin:0 0 16px">We detected a problem while loading the storefront. The report below identifies what the browser could observe; it does not change your device settings.</p><div id="jam-diagnostic-summary" style="background:#f1e9e8;border-radius:13px;padding:12px;margin-bottom:12px;font-weight:650"></div><div style="font-weight:650;margin:14px 0 6px">Detected issues</div><div id="jam-diagnostic-issues" style="font-size:12px;overflow-wrap:anywhere"></div><details style="margin-top:14px"><summary style="cursor:pointer;font-weight:650">Device and browser report</summary><pre id="jam-diagnostic-details" style="white-space:pre-wrap;overflow-wrap:anywhere;background:#f0f1ef;border-radius:12px;padding:12px;font:11px/1.45 ui-monospace,monospace;max-height:190px;overflow:auto"></pre></details><div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:18px"><button id="jam-diagnostic-copy" style="border:0;border-radius:12px;background:#17232c;color:white;padding:12px 15px;font-weight:650">Copy diagnostic report</button><button id="jam-diagnostic-retry" style="border:1px solid #d9dfe1;border-radius:12px;background:white;color:#17232c;padding:12px 15px;font-weight:650">Retry JAM</button></div><p style="font-size:11px;color:#737c81;margin:13px 0 0">Your report stays on this device unless you choose to copy it. No passwords, account tokens or payment details are collected.</p></section>';
      document.body.appendChild(root);
      render();
      root.querySelector("#jam-diagnostic-copy").onclick = function () {
        var data = JSON.stringify(buildReport(), null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(data).then(function () { this.textContent = "Report copied"; }.bind(this)).catch(function () { fallbackCopy(data); });
        } else fallbackCopy(data);
      };
      root.querySelector("#jam-diagnostic-retry").onclick = function () { location.reload(); };
    }
    if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount, { once: true });
  }
  function fallbackCopy(data) {
    var area = document.createElement("textarea"); area.value = data; area.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(area); area.select();
    try { document.execCommand("copy"); } catch (_) {}
    area.remove();
  }
  function buildReport() {
    return { application: "JAM", diagnosticMode: "automatic-startup-failure-popup", version: 1,
      generatedAt: new Date().toISOString(), firstFailureAt: firstFailureAt,
      environment: environment(), issues: issues.slice(), warnings: warnings.slice(),
      browserCapabilities: { serviceWorker: "serviceWorker" in navigator, cacheStorage: "caches" in window,
        localStorage: (function(){ try { var k="__jam_diag"; localStorage.setItem(k,"1"); localStorage.removeItem(k); return "available"; } catch(e) { return "blocked: "+e.name; } })() } };
  }
  function render() {
    var summary = document.getElementById("jam-diagnostic-summary");
    var list = document.getElementById("jam-diagnostic-issues");
    var details = document.getElementById("jam-diagnostic-details");
    if (!summary || !list || !details) return;
    var latest = issues[issues.length - 1] || {};
    summary.textContent = likelyCause(latest);
    list.innerHTML = issues.map(function (x, i) {
      var line = document.createElement("div");
      line.style.cssText = "padding:9px 0;border-top:1px solid #e7e4df";
      line.textContent = (i + 1) + ". " + x.type + ": " + x.message + (x.detail ? " — " + x.detail : "");
      return line.outerHTML;
    }).join("");
    details.textContent = JSON.stringify(buildReport(), null, 2);
  }
  function likelyCause(issue) {
    var type = String(issue && issue.type || "").toLowerCase();
    if (type.indexOf("resource load") >= 0)
      return "Likely cause: a required app resource failed to load. The report identifies the affected URL.";
    if (type.indexOf("runtime") >= 0 || type.indexOf("promise") >= 0 || type.indexOf("exception") >= 0)
      return "Likely cause: a JavaScript startup/runtime error interrupted the app. Review the error message and stack details.";
    if (type.indexOf("startup timeout") >= 0 || type.indexOf("blank") >= 0)
      return "Likely cause: the page arrived, but the storefront did not finish rendering.";
    return "A storefront startup failure was detected. Review the technical details below.";
  }
  window.addEventListener("error", function (event) {
    var target = event.target;
    // Media failures (especially product photography on slow mobile networks) are
    // non-fatal. Do not mistake a bubbling IMG error for a window JS exception.
    if (target && target !== window && target.tagName === "IMG") {
      addWarning("Image load failure", "An image could not be loaded", [
        target.currentSrc || target.src || "Image URL unavailable",
        target.alt ? "alt: " + target.alt : "",
        "complete: " + target.complete,
        "natural size: " + target.naturalWidth + "x" + target.naturalHeight
      ].filter(Boolean).join(" | "));
      return;
    }
    if (target && target !== window && (target.tagName === "SCRIPT" || target.tagName === "LINK")) {
      addIssue("Resource load failure", target.tagName + " failed to load", target.src || target.href || "URL unavailable");
      return;
    }
    // Other element resource errors do not represent uncaught JS exceptions.
    if (target && target !== window) {
      addWarning("Resource load warning", (target.tagName || "Page resource") + " failed to load", target.src || target.href || "Resource URL unavailable");
      return;
    }
    var error = event.error;
    var detail = [
      event.filename || "",
      event.lineno ? "line " + event.lineno : "",
      event.colno ? "column " + event.colno : "",
      error && (error.stack || (error.name ? error.name + ": " : "") + (error.message || "")),
      target && target !== window ? "event target: " + (target.tagName || target.constructor && target.constructor.name || "unknown") : ""
    ].filter(Boolean).join("\\n");
    addIssue("JavaScript runtime error", event.message || (error && error.message) || "Uncaught browser error", detail || "The browser did not expose a source location or exception stack.");
  }, true);
  window.addEventListener("unhandledrejection", function (event) {
    var reason = event.reason;
    addIssue("Unhandled promise rejection", reason && (reason.stack || reason.message) || String(reason || "No rejection detail"));
  });
  window.addEventListener("DOMContentLoaded", function () {
    window.setTimeout(function () {
      if (document.body && document.body.innerText.trim().length < 24)
        addIssue("Startup timeout", "The document loaded but the page remained effectively blank after 18 seconds.");
      var text = (document.body && document.body.innerText || "").toLowerCase();
      if (text.indexOf("application error: a client-side exception") >= 0)
        addIssue("Next.js client application error", "The framework reported a client-side exception during startup.");
    }, 18000);
  }, { once: true });
  window.addEventListener("jam:startup-failed", function (event) {
    var d = event.detail || {};
    addIssue("Application startup failure", d.message || "The JAM application reported that it could not start.", d.detail || null);
  });
})();
`;

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><head><script dangerouslySetInnerHTML={{ __html: failureDiagnostics }} /></head><body><PwaProvider><FirstVisitWelcome />{children}<PostSignupInstallPrompt /></PwaProvider></body></html>;
}
