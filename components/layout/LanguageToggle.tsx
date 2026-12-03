"use client";

import { useI18n } from "@/lib/i18n";
import type { Locale } from "@/lib/types";
import { cn } from "@/lib/utils";

/** `TR / EN` in monospace; the active locale is lit. */
export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div role="group" aria-label={t.nav.language} className={cn("inline-flex items-center font-mono text-[12px] tracking-[0.08em] uppercase", className)}>
      {(["tr", "en"] as Locale[]).map((l, i) => (
        <span key={l} className="inline-flex items-center">
          {i > 0 && (
            <span className="px-0.5 text-dim" aria-hidden>
              /
            </span>
          )}
          <button
            type="button"
            onClick={() => setLocale(l)}
            aria-pressed={locale === l}
            className={cn("press grid h-10 min-w-9 place-items-center px-1.5 uppercase pointer-coarse:h-11 pointer-coarse:min-w-11 transition-colors duration-150", locale === l ? "text-paper" : "text-mist hover:text-paper")}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
