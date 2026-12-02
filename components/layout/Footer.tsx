"use client";

import { useI18n } from "@/lib/i18n";
import { isTmdbEnabled } from "@/lib/tmdb";
import { cn } from "@/lib/utils";

export function Disclaimer({ className, withTmdb = false }: { className?: string; withTmdb?: boolean }) {
  const { t } = useI18n();
  return (
    <footer className={cn("text-[11px] leading-relaxed text-dim", className)}>
      <p>{t.footer.disclaimer}</p>
      {withTmdb && isTmdbEnabled() && <p className="mt-1">{t.footer.tmdb}</p>}
    </footer>
  );
}
