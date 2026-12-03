import { ImageResponse } from "next/og";
import { ogFonts } from "@/lib/og/fonts";

export const alt = "Meetboxd — Find someone who stays for the credits.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#090909";
const LINE = "#262626";
const PAPER = "#F5F5F3";
const MIST = "#8A8A8E";
const COBALT = "#0038FF";

/** 1200×630 OpenGraph card in the Swiss grid: masthead, monumental headline, a cobalt MATCH block, 1px rules. */
export default async function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: INK, color: PAPER, fontFamily: "Barlow Condensed" }}>
        {/* Masthead */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 96, padding: "0 48px", borderBottom: `2px solid ${LINE}` }}>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 800, letterSpacing: -1 }}>MEETBOXD</div>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 500, color: MIST, letterSpacing: 2 }}>ISTANBUL · ANKARA · IZMIR</div>
        </div>
        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, padding: "0 48px", borderBottom: `2px solid ${LINE}` }}>
          <div style={{ display: "flex", fontSize: 118, fontWeight: 800, lineHeight: 0.92, letterSpacing: -2, whiteSpace: "nowrap" }}>FIND SOMEONE WHO</div>
          <div style={{ display: "flex", fontSize: 118, fontWeight: 800, lineHeight: 0.92, letterSpacing: -2, whiteSpace: "nowrap" }}>STAYS FOR THE CREDITS.</div>
        </div>
        {/* Bottom band: four cells, the last one cobalt */}
        <div style={{ display: "flex", height: 120 }}>
          {["FOUR FAVORITES", "DOUBLE FEATURES", "160 FILMS"].map((label, i) => (
            <div key={label} style={{ display: "flex", alignItems: "center", flex: 1, padding: "0 28px", fontSize: 26, fontWeight: 500, letterSpacing: 2, color: MIST, whiteSpace: "nowrap", borderLeft: i > 0 ? `2px solid ${LINE}` : "none" }}>
              {`0${i + 1} / ${label}`}
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 300, background: COBALT, color: "#FFFFFF", fontSize: 64, fontWeight: 800 }}>87% MATCH</div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
