import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "JAM — Jomi's Aura & Mart", description: "Discover your signature scent and everyday essentials." };
export const viewport: Viewport = { themeColor: "#fbfaf8", width: "device-width", initialScale: 1 };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
