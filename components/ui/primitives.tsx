"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { filmTitle, filmTitleLang, personLang } from "@/lib/locale-text";
import type { Film, Mode } from "@/lib/types";
import { cn } from "@/lib/utils";

// -- Button -------------------------------------------------------------------

type Variant = "primary" | "accent" | "ghost" | "subtle" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-paper text-ink hover:bg-white",
  accent: "bg-cobalt text-white hover:bg-cobalt-hover",
  ghost: "border border-line-strong text-paper hover:border-paper/60 hover:bg-card-2",
  subtle: "bg-card-2 text-paper hover:bg-card-3",
  danger: "border border-paper/40 text-paper hover:bg-paper hover:text-ink",
};

/** Button look for links (`<Link className={buttonClass("accent", "lg")}>`), so a button never nests in an anchor. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "press inline-flex items-center justify-center gap-2.5 font-mono font-medium uppercase tracking-[0.08em] whitespace-nowrap disabled:pointer-events-none disabled:opacity-40",
    size === "sm" && "h-9 px-3.5 text-[11px] pointer-coarse:h-11",
    size === "md" && "h-11 px-5 text-[12px]",
    size === "lg" && "h-12 px-6 text-[13px]",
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

// -- Toggle (square chip) -----------------------------------------------------

export function Chip({ active, children, onClick, className }: { active?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "press inline-flex h-10 items-center gap-1.5 border px-3.5 font-mono text-[11px] uppercase tracking-[0.06em]",
        active ? "border-cobalt bg-cobalt text-white" : "border-line text-mist hover:border-line-strong hover:text-paper",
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
    <span
      className={cn(
        "inline-flex items-center border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em]",
        highlight ? "border-cobalt bg-cobalt text-white" : "border-line text-mist",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Monospace label: `FOUR FAVORITES // 01 IN COMMON`. */
export function Mono({ children, className, as: As = "p" }: { children: ReactNode; className?: string; as?: "p" | "span" | "h2" | "h3" | "h4" | "dt" }) {
  return <As className={cn("mono", className)}>{children}</As>;
}

// -- Mode -----------------------------------------------------------------------

/** "Film Buddy / Date", "Date" … as plain metadata. */
export function modeText(mode: Mode, t: ReturnType<typeof useI18n>["t"]) {
  return mode === "both" ? `${t.modes.buddy} / ${t.modes.date}` : t.modes[mode];
}

export function ModeTag({ mode, className }: { mode: Mode; className?: string }) {
  const { t } = useI18n();
  return <span className={className}>{modeText(mode, t)}</span>;
}

// -- Match block ----------------------------------------------------------------

/** Solid cobalt rectangle: `87% MATCH`. The only way a score is shown. */
export function MatchBlock({ score, className, size = "md" }: { score: number; className?: string; size?: "sm" | "md" | "lg" }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-cobalt whitespace-nowrap text-white",
        size === "sm" && "h-8 px-2.5 font-mono text-[11px] tracking-[0.06em] uppercase tabular-nums",
        size === "md" && "h-10 px-3.5 font-mono text-[12.5px] tracking-[0.06em] uppercase tabular-nums",
        size === "lg" && "display h-[4.5rem] px-5 text-[2.1rem] tracking-[-0.01em] tabular-nums",
        className,
      )}
      aria-label={t.card.matchLabel(score)}
    >
      {t.common.percent(score)} {t.card.match}
    </span>
  );
}

/** Back-compat name for the old pill. */
export const MatchPill = MatchBlock;

// -- Rating -------------------------------------------------------------------

/** Letterboxd-style ★★★★½. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <span className={cn("inline-flex items-baseline tracking-[0.06em] text-paper", className)} aria-label={`${rating} / 5`}>
      {"★".repeat(full)}
      {half && <span className="text-[0.9em]">½</span>}
    </span>
  );
}

/** `IMDB 8.1` / `TMDB 7.9`, whichever the film carries. */
export function FilmRating({ film, className }: { film: { imdbRating?: number; tmdbRating?: number }; className?: string }) {
  const value = film.imdbRating ?? film.tmdbRating;
  if (!value) return null;
  return (
    <span className={cn("inline-flex items-baseline gap-1 font-mono uppercase tabular-nums", className)}>
      {film.imdbRating ? "IMDb" : "TMDB"} {value.toFixed(1)}
    </span>
  );
}

/** `WONG KAR-WAI · 2000` (director when known, else the year alone). */
export function filmCaption(f: { director?: string; year: number }) {
  return f.director ? `${f.director} · ${f.year}` : String(f.year || "");
}

/** `lang` for a caption led by the director's name (Turkish directors keep their İ). */
export function captionLang(f: { director?: string }) {
  return personLang(f.director ?? "");
}

/** `DIRECTOR · YEAR`, cased by the director's language (a Turkish name keeps its İ, `KAR-WAI` never becomes `KAR-WAİ`). */
export function FilmCaption({ film, className }: { film: { director?: string; year: number }; className?: string }) {
  return (
    <span lang={captionLang(film)} className={className}>
      {filmCaption(film)}
    </span>
  );
}

/** A film's title in the UI language (Turkish films by their original title in TR), cased by its own language. */
export function FilmTitle({ film, className }: { film: Pick<Film, "title" | "originalTitle" | "country">; className?: string }) {
  const { locale } = useI18n();
  return (
    <span lang={filmTitleLang(film, locale)} className={className}>
      {filmTitle(film, locale)}
    </span>
  );
}

/** A person's name, cased by the name's language (`ZEYNEP DEMİR` in every UI). */
export function PersonName({ name, className }: { name: string; className?: string }) {
  return (
    <span lang={personLang(name)} className={className}>
      {name}
    </span>
  );
}

// -- Wordmark -------------------------------------------------------------------

export function Logo({ className }: { className?: string; compact?: boolean }) {
  return <span className={cn("display text-[2rem] leading-none tracking-[-0.015em] text-paper", className)}>Meetboxd</span>;
}
