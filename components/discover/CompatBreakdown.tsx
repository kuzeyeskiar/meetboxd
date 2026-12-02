"use client";

import { motion } from "framer-motion";
import { WEIGHTS, type Compatibility, type Dimension } from "@/lib/compatibility";
import { describeHighlight } from "@/lib/highlights";
import { useI18n } from "@/lib/i18n";
import { IconCheck } from "../ui/Icons";

export function HighlightList({ compat, limit = 6 }: { compat: Compatibility; limit?: number }) {
  const { t, locale } = useI18n();
  if (!compat.highlights.length) return <p className="text-sm text-mist">{t.detail.noHighlights}</p>;
  return (
    <ul className="flex flex-col gap-2.5">
      {compat.highlights.slice(0, limit).map((h, i) => (
        <motion.li
          key={`${h.kind}-${i}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05, duration: 0.35 }}
          className="flex items-start gap-2.5 text-[14px] leading-snug text-paper/90"
        >
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-green/12 text-green">
            <IconCheck size={13} strokeWidth={2.5} />
          </span>
          {describeHighlight(h, t, locale)}
        </motion.li>
      ))}
    </ul>
  );
}

export function BreakdownBars({ compat }: { compat: Compatibility }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-3">
      {(Object.keys(WEIGHTS) as Dimension[]).map((d, i) => {
        const pct = Math.round(compat.breakdown[d] * 100);
        return (
          <div key={d}>
            <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
              <span className="text-mist">
                {t.detail.dimensions[d]} <span className="text-dim tabular-nums">· {Math.round(WEIGHTS[d] * 100)}%</span>
              </span>
              <span className="font-semibold tabular-nums text-paper">{pct}</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-white/8">
              <motion.div
                className="h-full rounded-full"
                style={{ background: pct >= 66 ? "#00E054" : pct >= 33 ? "#40BCF4" : "#FF8000" }}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ delay: 0.1 + i * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
