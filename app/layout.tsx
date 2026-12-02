import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/inter";
import "./globals.css";
import { Splash } from "@/components/layout/Splash";
import { ClientRoot } from "@/components/providers";

export const metadata: Metadata = {
  title: "Meetboxd — Find someone whose Four Favorites rhyme with yours",
  description:
    "A social discovery app for cinephiles. Match on your Four Favorites, directors and hot takes — for dates or film buddies.",
  applicationName: "Meetboxd",
  openGraph: {
    title: "Meetboxd",
    description: "Match on your Four Favorites. Dates and film buddies for people who log every film.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#111519",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="grain min-h-full">
        <Suspense fallback={<Splash />}>
          <ClientRoot>{children}</ClientRoot>
        </Suspense>
      </body>
    </html>
  );
}
