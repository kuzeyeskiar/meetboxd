"use client";

/**
 * The few glyphs that aren't typography. In this system most controls speak
 * in monospace and arrows (`[ ← PASS ]`, `LIKE →`); Phosphor covers the rest.
 */
import { ArrowLeft, MagnifyingGlass, PaperPlaneTilt, type Icon as PhosphorIcon, type IconWeight } from "@phosphor-icons/react";

export interface IconProps {
  size?: number;
  className?: string;
  weight?: IconWeight;
}

const make = (Glyph: PhosphorIcon, defaultWeight: IconWeight = "regular") =>
  function Icon({ size = 20, className, weight = defaultWeight }: IconProps) {
    return <Glyph size={size} weight={weight} className={className} aria-hidden focusable={false} />;
  };

export const IconArrowLeft = make(ArrowLeft);
export const IconSearch = make(MagnifyingGlass);
export const IconSend = make(PaperPlaneTilt);
