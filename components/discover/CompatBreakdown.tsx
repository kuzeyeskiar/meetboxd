"use client";

import { motion } from "framer-motion";
import { WEIGHTS, type Compatibility, type Dimension } from "@/lib/compatibility";
import { describeHighlight } from "@/lib/highlights";
import { useI18n } from "@/lib/i18n";

/** Reasons you'd get along, as an editorial list with a short amber rule per line. */
export function HighlightList({ compat, limit = 6 }: { compat: Compatibility; limit?: number }) {
  const { t, locale } = useI18n();
  if (!compat.highlights.length) return <p className="text-[14px] leading-relaxed text-mist">{t.detail.noHighlights}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {compat.highlights.slice(0, limit).map((h, i) => (
        <li key={`${h.kind}-${i}`} className="flex items-start gap-3 text-[14.5px] leading-snug text-paper/90">
          <span className="mt-[0.6em] h-px w-3.5 shrink-0 bg-amber" aria-hidden />
          {describeHighlight(h, t, locale)}
        </li>
      ))}
    </ul>
  );
}

/** Per-dimension score as thin amber rules. Scale animates once, on transform only. */
export function BreakdownBars({ compat }: { compat: Compatibility }) {
  const { t } = useI18n();
  return (
    <dl className="flex flex-col gap-3.5">
      {(Object.keys(WEIGHTS) as Dimension[]).map((d) => {
        const pct = Math.round(compat.breakdown[d] * 100);
        return (
          <div key={d}>
            <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
              <dt className="text-mist">
                {t.detail.dimensions[d]} <span className="text-dim tabular-nums">{t.common.percent(Math.round(WEIGHTS[d] * 100))}</span>
              </dt>
              <dd className="font-medium text-paper tabular-nums">{pct}</dd>
            </div>
            <div className="h-[3px] overflow-hidden rounded-full bg-white/[0.07]">
              <motion.div
                className="h-full origin-left rounded-full bg-amber"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: pct / 100 }}
                transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
              />
            </div>
          </div>
        );
      })}
    </dl>
  );
}
