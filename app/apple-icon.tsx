import { ImageResponse } from "next/og";
import { ogFonts } from "@/lib/og/fonts";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the M of MEETBOXD on carbon, a cobalt bar. Square corners (iOS rounds them itself). */
export default async function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#090909", color: "#F5F5F3", fontFamily: "Barlow Condensed" }}>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", fontSize: 132, fontWeight: 800, letterSpacing: -4 }}>M</div>
        <div style={{ display: "flex", height: 28, background: "#0038FF" }} />
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
