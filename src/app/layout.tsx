import type { Metadata } from "next";
import { Fraunces, Outfit, IBM_Plex_Mono } from "next/font/google";
import { Header } from "@/components/header";
import { ThemeToggle } from "@/components/theme-toggle";
import { Assistant } from "@/components/assistant";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const sans = Outfit({ subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.AUTH_URL ?? "https://kaliwolf24.github.io/VoltCart"),
  title: { default: "Voltcart — AI finds winning products and runs the store", template: "%s — Voltcart" },
  description: "Voltcart scouts products, sources suppliers, and checks out through Stripe. Accounts, orders, and admin are included.",
  verification: { google: "V4rc7y6ucjspxinvnm9-tlhssmsJvUObcBPPnvQndJg" },
  openGraph: {
    title: "Voltcart",
    description: "AI dropshipping storefront with real checkout.",
    url: "/",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Voltcart" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://kaliwolf24.github.io/VoltCart/#organization",
      name: "Voltcart",
      url: "https://kaliwolf24.github.io/VoltCart/",
      logo: { "@type": "ImageObject", url: "https://kaliwolf24.github.io/VoltCart/og.png" },
    },
    {
      "@type": "WebSite",
      "@id": "https://kaliwolf24.github.io/VoltCart/#website",
      name: "Voltcart",
      url: "https://kaliwolf24.github.io/VoltCart/",
      publisher: { "@id": "https://kaliwolf24.github.io/VoltCart/#organization" },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen font-sans">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="rail" aria-hidden />
        <ThemeToggle />
        <Header />
        <div className="pl-4">{children}</div>
        <Assistant />
      </body>
    </html>
  );
}
