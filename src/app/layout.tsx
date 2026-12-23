import type { Metadata, Viewport } from "next";
import { PwaProvider } from "@/components/pwa-provider";
import FirstVisitWelcome from "@/components/first-visit-welcome";
import PostSignupInstallPrompt from "@/components/post-signup-install-prompt";
import "./globals.css";

const basePath = process.env.NODE_ENV === "production" ? "/jam-commerce" : "";
export const metadata: Metadata = {
  title: "JAM — Jomi's Aura & Mart",
  description: "Discover your signature scent and everyday essentials.",
  manifest: `${basePath}/manifest.webmanifest`,
  icons: { icon: `${basePath}/icon.svg`, apple: `${basePath}/apple-touch-icon.svg` },
  appleWebApp: { capable: true, title: "JAM", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#17232C", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body><PwaProvider><FirstVisitWelcome />{children}<PostSignupInstallPrompt /></PwaProvider></body></html>;
}
