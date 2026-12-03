"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import type { Mode } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Mark } from "../layout/Splash";

// -- Button -------------------------------------------------------------------

type Variant = "primary" | "accent" | "ghost" | "subtle" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-paper text-ink hover:bg-white shadow-[inset_0_-1px_0_rgb(0_0_0/0.12),0_8px_20px_-10px_rgb(2_4_7/0.7)]",
  accent: "bg-amber text-ink hover:bg-[#EDA053] shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_24px_-12px_rgb(232_146_58/0.55)]",
  ghost: "border border-line-strong text-paper hover:border-white/20 hover:bg-white/[0.04]",
  subtle: "bg-white/[0.05] text-paper hover:bg-white/[0.08]",
  danger: "border border-danger/40 text-danger hover:bg-danger/10",
};

type Size = "sm" | "md" | "lg";

/** Button look for links (`<Link className={buttonClass("accent", "lg")}>`), so we never nest a button in an anchor. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "press inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap disabled:pointer-events-none disabled:opacity-40",
    size === "sm" && "h-9 px-4 text-[13px]",
    size === "md" && "h-11 px-5 text-[14px]",
    size === "lg" && "h-12 px-6 text-[15px]",
    VARIANTS[variant],
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }>(function Button(
  { variant = "primary", size = "md", className, ...rest },
  ref,
) {
  return <button ref={ref} className={buttonClass(variant, size, className)} {...rest} />;
});

// -- Chip ---------------------------------------------------------------------

export function Chip({ active, children, onClick, className }: { active?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "press inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-[13px]",
        active ? "border-amber/55 bg-amber/[0.12] text-paper" : "border-line text-mist hover:border-line-strong hover:text-paper",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Non-interactive tag. */
export function Tag({ children, className, highlight }: { children: ReactNode; className?: string; highlight?: boolean }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-1 text-[12px]", highlight ? "border-amber/40 text-paper" : "border-line text-mist", className)}>
      {children}
    </span>
  );
}

// -- Mode tag -------------------------------------------------------------------

/** "Date", "Film Buddy" or both. Quiet text, no colour coding. */
export function ModeTag({ mode, className }: { mode: Mode; className?: string }) {
  const { t } = useI18n();
  return <span className={cn("text-[13px] text-paper/75", className)}>{mode === "both" ? `${t.modes.date} · ${t.modes.buddy}` : t.modes[mode]}</span>;
}

// -- Match pill ---------------------------------------------------------------

/** "91% match" on frosted glass. The only way a score is shown. */
export function MatchPill({ score, className, size = "md" }: { score: number; className?: string; size?: "sm" | "md" | "lg" }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "glass-light inline-flex items-baseline gap-1 rounded-full text-paper",
        size === "sm" && "px-2.5 py-1 text-[12px]",
        size === "md" && "px-3 py-1.5 text-[13px]",
        size === "lg" && "px-4 py-2 text-[15px]",
        className,
      )}
      aria-label={t.card.matchLabel(score)}
    >
      <span className="font-semibold tabular-nums">{t.common.percent(score)}</span>
      <span className="text-paper/70">{t.card.match}</span>
    </span>
  );
}

// -- Rating -------------------------------------------------------------------

/** Letterboxd-style ★★★★½ in amber. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <span className={cn("inline-flex items-baseline tracking-[0.06em] text-amber", className)} aria-label={`${rating} / 5`}>
      {"★".repeat(full)}
      {half && <span className="text-[0.9em]">½</span>}
    </span>
  );
}

/** "IMDb 8.1" / "TMDB 7.9", whichever the film carries. */
export function FilmRating({ film, className }: { film: { imdbRating?: number; tmdbRating?: number }; className?: string }) {
  const value = film.imdbRating ?? film.tmdbRating;
  if (!value) return null;
  return (
    <span className={cn("inline-flex items-baseline gap-1 tabular-nums", className)}>
      <span className="text-[0.85em] font-semibold tracking-wide opacity-70">{film.imdbRating ? "IMDb" : "TMDB"}</span>
      {value.toFixed(1)}
    </span>
  );
}

// -- Logo ---------------------------------------------------------------------

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark size={24} />
      {!compact && <span className="font-serif text-[1.5rem] leading-none text-paper">Meetboxd</span>}
    </span>
  );
}
