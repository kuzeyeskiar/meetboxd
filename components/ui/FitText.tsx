"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useMediaQuery } from "@/lib/hooks";
import { cn } from "@/lib/utils";

/**
 * A display line sized to exactly fill its container's width (one line,
 * edge to edge, like a masthead). Below `md` it wraps at a fixed size instead.
 * Sizing writes `font-size` directly (no React state), re-runs on resize and
 * once webfonts are ready, so there is no visible jump after the first frame.
 */
export function FitText({ children, className, max = 220, as: As = "h1" }: { children: ReactNode; className?: string; max?: number; as?: "h1" | "h2" | "p" }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const wide = useMediaQuery("(min-width: 768px)");

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!wide) {
      el.style.fontSize = "";
      return;
    }
    const parent = el.parentElement!;
    const fit = () => {
      const cs = getComputedStyle(parent);
      const avail = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      el.style.fontSize = "100px";
      const natural = el.scrollWidth;
      if (natural > 0) el.style.fontSize = `${Math.min(max, (100 * avail) / natural)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(parent);
    document.fonts?.ready.then(fit).catch(() => undefined);
    return () => ro.disconnect();
  }, [wide, max, children]);

  return (
    <As ref={ref} className={cn("display", wide ? "whitespace-nowrap" : "text-[3.3rem]", className)} style={wide ? { fontSize: "7vw" } : undefined}>
      {children}
    </As>
  );
}
