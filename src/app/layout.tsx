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
  return <html lang="en"><head><script dangerouslySetInnerHTML={{__html: `(()=>{const root=document.documentElement;let theme;try{const saved=localStorage.getItem("jam-theme");if(saved==="dark"||saved==="light")theme=saved;}catch(e){}if(!theme){try{theme=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}catch(e){theme="light";}}root.dataset.theme=theme;root.style.colorScheme=theme;})();`}} /></head><body><ThemeProvider><PwaProvider><FirstVisitWelcome />{children}<PostSignupInstallPrompt /></PwaProvider></ThemeProvider></body></html>;
}
