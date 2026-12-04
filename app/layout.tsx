import type { Metadata, Viewport } from "next";
import { SITE_NAME, SITE_URL, listingCopy } from "@/lib/seo";
import "./globals.css";
import "./nowplaying.css";

const home = listingCopy(null, null);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: home.title, template: `%s | ${SITE_NAME}` },
  description: home.description,
  applicationName: SITE_NAME,
  keywords: [
    "live radio",
    "online radio",
    "internet radio",
    "free radio",
    "FM radio online",
    "listen to radio online",
    "radio stations",
    "world radio",
    "music radio",
    "news radio",
    "radio app",
    "Bollywood radio",
    "Hindi FM",
    "jazz radio",
    "lofi radio",
    "classical radio",
  ],
  authors: [{ name: "Ajay Choudhary", url: "https://ajaychoudhary.netlify.app/" }],
  creator: "Ajay Choudhary",
  category: "music",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: home.title,
    description: home.description,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: home.title, description: home.description },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0e0c15",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
