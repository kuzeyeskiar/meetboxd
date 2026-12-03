"use client";

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { cn } from "@/lib/utils";

/** Letterboxd-style 5-star input with half-star precision (click left/right half). */
export function StarInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  const valueFromEvent = (e: MouseEvent<HTMLButtonElement>, i: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return e.clientX - rect.left < rect.width / 2 ? i + 0.5 : i + 1;
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, value + 0.5));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(0.5, value - 0.5));
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0.5}
        aria-valuemax={5}
        aria-valuenow={value}
        aria-valuetext={`${value} / 5`}
        onKeyDown={onKey}
        onMouseLeave={() => setHover(null)}
        className="flex items-center"
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = shown >= i + 1 ? 1 : shown >= i + 0.5 ? 0.5 : 0;
          return (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              aria-hidden
              onMouseMove={(e) => setHover(valueFromEvent(e, i))}
              onClick={(e) => onChange(valueFromEvent(e, i))}
              className="relative h-9 w-8 text-[28px] leading-none"
            >
              <span className="absolute inset-0 flex items-center justify-center text-line-strong">★</span>
              <span
                className={cn("absolute inset-0 flex items-center justify-center overflow-hidden text-paper transition-[clip-path] duration-150")}
                style={{ clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }}
              >
                ★
              </span>
            </button>
          );
        })}
      </div>
      <span className="min-w-10 font-mono text-[13px] tabular-nums text-mist">{value ? value.toFixed(1) : "–"}</span>
    </div>
  );
}
