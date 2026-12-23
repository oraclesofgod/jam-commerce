import type { Metadata } from "next";
import { MobileDock } from "@/components/mobile-dock";
import { BagProvider } from "@/components/bag-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "JAM — Jomi's Aura & Mart",
    template: "%s | JAM",
  },
  description:
    "Discover considered fragrances, accessories and everyday luxuries at Jomi's Aura & Mart.",
  applicationName: "JAM",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <BagProvider>
          {children}
          <MobileDock />
        </BagProvider>
      </body>
    </html>
  );
}
