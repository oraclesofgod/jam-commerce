import type { NextConfig } from "next";

// GitHub Pages serves this project from /jam-commerce; Vercel serves it at /.
// Keep the deployment prefix explicit so the same source builds correctly on both hosts.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
