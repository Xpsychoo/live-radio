import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./nowplaying.css";

export const metadata: Metadata = {
  title: "Live Radio",
  description: "Listen to thousands of live radio stations from around the world, free.",
  applicationName: "Live Radio",
  appleWebApp: { capable: true, title: "Live Radio", statusBarStyle: "black-translucent" },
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
