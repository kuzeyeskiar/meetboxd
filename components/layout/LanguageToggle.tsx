"use client";

import { useI18n } from "@/lib/i18n";
import type { Locale } from "@/lib/types";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div role="group" aria-label={t.nav.language} className={cn("inline-flex h-10 items-center rounded-full border border-line p-0.5 text-[11px] font-semibold tracking-[0.12em]", className)}>
      {(["en", "tr"] as Locale[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={cn(
            "h-full min-w-9 rounded-full px-2.5 uppercase transition-colors duration-150",
            locale === l ? "bg-paper text-ink" : "text-mist hover:text-paper",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
