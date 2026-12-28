import type { Metadata, Viewport } from "next";
import { PwaProvider } from "@/components/pwa-provider";
import { ThemeProvider } from "@/components/theme-provider";
import FirstVisitWelcome from "@/components/first-visit-welcome";
import PostSignupInstallPrompt from "@/components/post-signup-install-prompt";
import "./globals.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const metadata: Metadata = {
  title: "JAM — Jomi's Aura & Mart",
  description: "Discover your signature scent and everyday essentials.",
  manifest: `${basePath}/manifest.webmanifest`,
  icons: { icon: [{ url: `${basePath}/favicon.svg`, type: "image/svg+xml", sizes: "any" }], shortcut: [{ url: `${basePath}/favicon.svg`, type: "image/svg+xml" }], apple: [{ url: `${basePath}/apple-touch-icon.svg`, type: "image/svg+xml" }] },
  appleWebApp: { capable: true, title: "JAM", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#17232C", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><head><script dangerouslySetInnerHTML={{__html: `(()=>{try{const saved=localStorage.getItem("jam-theme");const theme=saved==="dark"||saved==="light"?saved:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;}catch(e){document.documentElement.dataset.theme="light";document.documentElement.style.colorScheme="light";}})();`}} /></head><body><ThemeProvider><PwaProvider><FirstVisitWelcome />{children}<PostSignupInstallPrompt /></PwaProvider></ThemeProvider></body></html>;
}
