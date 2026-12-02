"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import type { Mode, Profile } from "@/lib/types";
import { cn, initials } from "@/lib/utils";

// -- Button -------------------------------------------------------------------

type Variant = "primary" | "accent" | "ghost" | "subtle" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-paper text-ink hover:bg-white",
  accent: "bg-orange text-ink hover:brightness-110",
  ghost: "border border-line-strong text-paper hover:bg-white/5",
  subtle: "bg-white/5 text-paper hover:bg-white/10",
  danger: "border border-orange/40 text-orange hover:bg-orange/10",
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }
>(function Button({ variant = "primary", size = "md", className, ...rest }, ref) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[background,filter,transform,opacity] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
        size === "sm" && "h-9 px-4 text-[13px]",
        size === "md" && "h-11 px-5 text-sm",
        size === "lg" && "h-13 px-7 text-[15px]",
        VARIANTS[variant],
        className,
      )}
      {...rest}
    />
  );
});

// -- Chip ---------------------------------------------------------------------

export function Chip({
  active,
  children,
  onClick,
  className,
  tone = "green",
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  tone?: "green" | "orange" | "blue";
}) {
  const tones = {
    green: "border-green/60 bg-green/10 text-green",
    orange: "border-orange/60 bg-orange/10 text-orange",
    blue: "border-blue/60 bg-blue/10 text-blue",
  };
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-200",
        active ? tones[tone] : "border-line text-mist hover:border-line-strong hover:text-paper",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Non-interactive tag. */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-mist", className)}>
      {children}
    </span>
  );
}

// -- Avatar -------------------------------------------------------------------

export function Avatar({ profile, size = 44, className }: { profile: Pick<Profile, "displayName" | "accent">; size?: number; className?: string }) {
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-serif text-paper", className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `radial-gradient(120% 120% at 30% 20%, ${profile.accent}, #14181c 78%)`,
        boxShadow: "inset 0 0 0 1px rgb(255 255 255 / .12)",
      }}
      aria-hidden
    >
      {initials(profile.displayName)}
    </span>
  );
}

// -- Mode badge ---------------------------------------------------------------

export function ModeBadge({ mode, className }: { mode: Mode; className?: string }) {
  const { t } = useI18n();
  const tone = mode === "date" ? "text-orange border-orange/40" : mode === "buddy" ? "text-blue border-blue/40" : "text-green border-green/40";
  const dot = mode === "date" ? "bg-orange" : mode === "buddy" ? "bg-blue" : "bg-green";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em]", tone, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {t.modes[mode]}
    </span>
  );
}

// -- Stars --------------------------------------------------------------------

export function Stars({ rating, className }: { rating: number; className?: string }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <span className={cn("inline-flex items-baseline tracking-[0.04em] text-green tabular-nums", className)} aria-label={`${rating} / 5`}>
      {"★".repeat(full)}
      {half && <span className="text-[0.85em]">½</span>}
    </span>
  );
}

// -- Score ring ---------------------------------------------------------------

export function scoreTone(score: number) {
  return score >= 75 ? "#00E054" : score >= 50 ? "#40BCF4" : "#FF8000";
}

export function ScoreRing({ score, size = 56, stroke = 3.5, label }: { score: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = scoreTone(score);
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} aria-label={label ? `${label}: ${score}%` : `${score}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgb(255 255 255 / .1)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          style={{ transition: "stroke-dashoffset .8s var(--ease-cinema)" }}
        />
      </svg>
      <span className="absolute font-semibold tabular-nums" style={{ fontSize: size * 0.27, color }}>
        {score}
        <span className="text-[0.6em] opacity-80">%</span>
      </span>
    </div>
  );
}

// -- Logo ---------------------------------------------------------------------

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden>
        <rect x="1" y="2" width="12" height="16" rx="2.5" fill="#FF8000" />
        <rect x="15" y="2" width="12" height="16" rx="2.5" fill="#40BCF4" />
        <rect x="11" y="7" width="6" height="6" rx="3" fill="#00E054" />
      </svg>
      {!compact && <span className="font-serif text-[1.55rem] leading-none tracking-tight text-paper">Meetboxd</span>}
    </span>
  );
}

// -- Section label --------------------------------------------------------------

export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cn("eyebrow", className)}>{children}</h3>;
}
