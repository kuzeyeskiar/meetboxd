import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "Meetboxd · Find someone who stays for the credits",
  description: "A social discovery app for cinephiles. Match on your Four Favorites, directors and hot takes, for dates or film buddies.",
  applicationName: "Meetboxd",
  openGraph: {
    title: "Meetboxd",
    description: "Match on your Four Favorites. Dates and film buddies for people who log every film.",
    type: "website",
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
