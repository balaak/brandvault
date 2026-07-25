import type { Metadata, Viewport } from "next";
import "./globals.css";

const title = "BrandVault — 4,772 brand logos, free to search and download";
const description =
  "A searchable directory of 4,772 company logos in clean SVG. Filter by category, select many at once, and export a set as one ZIP. No signup, no watermarks, no ads.";

// Social crawlers cannot resolve relative image paths, so OG/Twitter URLs must
// be absolute. Set SITE_URL at build time; the GitHub Pages default is below.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://balaak.github.io/brandvault";
const ogImage = `${siteUrl}/og.png`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s — BrandVault" },
  description,
  applicationName: "BrandVault",
  keywords: ["brand logos", "svg logos", "logo directory", "brand assets", "download logos"],
  authors: [{ name: "91pixels" }],
  openGraph: {
    title,
    description,
    type: "website",
    siteName: "BrandVault",
    url: siteUrl,
    images: [{ url: ogImage, width: 1200, height: 630, alt: "BrandVault — every brand mark, one search away" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [ogImage] },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
