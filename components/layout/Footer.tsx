"use client";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function Disclaimer({ className, withSources = false }: { className?: string; withSources?: boolean }) {
  const { t } = useI18n();
  return (
    <footer className={cn("font-mono text-[11px] leading-relaxed tracking-[0.02em] text-mist", className)}>
      <p>{t.footer.disclaimer}</p>
      {withSources && <p className="mt-1">{t.footer.sources}</p>}
    </footer>
  );
}
