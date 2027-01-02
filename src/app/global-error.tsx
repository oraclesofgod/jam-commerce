"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("JAM_GLOBAL_CLIENT_ERROR", error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", background: "#f8f7f4", color: "#242522", fontFamily: "Arial, sans-serif" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
          <section style={{ width: "min(100%, 520px)", padding: 24, border: "1px solid #dedbd3", borderRadius: 18, background: "#fff" }}>
            <p style={{ fontSize: 11, letterSpacing: "0.16em", fontWeight: 700 }}>JAM · DIAGNOSTICS</p>
            <h1 style={{ fontSize: 25, lineHeight: 1.2 }}>We hit an unexpected error.</h1>
            <p style={{ lineHeight: 1.6 }}>The page could not finish loading. The diagnostic details below will help us identify the exact browser-side failure.</p>
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", padding: 14, background: "#f2f0eb", borderRadius: 10, fontSize: 12, lineHeight: 1.5 }}>{error.message || "No error message was exposed by the browser."}{error.digest ? "\n\nReference: " + error.digest : ""}{error.stack ? "\n\n" + error.stack.slice(0, 1800) : ""}</pre>
            <button onClick={reset} style={{ border: 0, borderRadius: 10, padding: "13px 18px", background: "#172b4d", color: "#fff", fontWeight: 700 }}>Try loading JAM again</button>
          </section>
        </main>
      </body>
    </html>
  );
}
