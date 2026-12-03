import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import { Providers } from "@/components/providers";

/** Absolute base for OpenGraph/Twitter image URLs: an explicit site URL, else the Vercel production domain, else localhost. */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Meetboxd · Find someone who stays for the credits",
  description: "A social discovery app for cinephiles. Match on your Four Favorites, directors and hot takes, for dates or film buddies.",
  applicationName: "Meetboxd",
  appleWebApp: { capable: true, title: "Meetboxd", statusBarStyle: "black-translucent" },
  openGraph: {
    title: "Meetboxd — Find someone who stays for the credits.",
    description: "Match on your Four Favorites. Dates and film buddies for people who log every film. Istanbul · Ankara · Izmir.",
    type: "website",
    siteName: "Meetboxd",
  },
  twitter: {
    card: "summary_large_image",
    title: "Meetboxd — Find someone who stays for the credits.",
    description: "Match on your Four Favorites. Dates and film buddies for people who log every film.",
  },
};

export const viewport: Viewport = {
  themeColor: "#090909",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
};

/**
 * The root layout always renders `{children}`: browser-only screens gate
 * themselves with <Screen> inside their own segment, so every route can be
 * prerendered and validated for instant navigation.
 */
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
