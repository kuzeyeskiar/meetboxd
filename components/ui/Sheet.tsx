"use client";

import { AnimatePresence, motion, useDragControls, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { useEffect, useId, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMediaQuery } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const DRAWER = [0.32, 0.72, 0, 1] as const; // iOS sheet curve

/** Open sheets, innermost last: only the top one answers Escape. */
const openSheets: number[] = [];
let sheetSeq = 0;

/**
 * Flat panel: bottom sheet on mobile (grab the bar to drag; dismisses on
 * distance or a flick, backdrop tracks it), side panel on desktop. Square
 * corners, 1px rules, no shadow, no blur.
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  label,
  children,
  footer,
  side = "right",
  wide = false,
  bleed = false,
  bar,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Accessible name when there is no visible title. */
  label?: string;
  children: ReactNode;
  footer?: ReactNode;
  side?: "right" | "left";
  wide?: boolean;
  /** Content runs edge to edge (it brings its own padding). */
  bleed?: boolean;
  /** A compact 1px-ruled toolbar (left side) instead of a display title; the close cell sits on its right. */
  bar?: ReactNode;
}) {
  const desktop = useMediaQuery("(min-width: 768px)");
  const { t } = useI18n();
  const titleId = useId();
  const dragControls = useDragControls();
  const y = useMotionValue(0);
  const backdrop = useTransform(y, [0, 400], [1, 0.2]);
  const startDrag = (e: ReactPointerEvent) => {
    if (!desktop) dragControls.start(e);
  };

  useEffect(() => {
    if (!open) return;
    const id = ++sheetSeq;
    openSheets.push(id);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openSheets[openSheets.length - 1] === id) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prev;
      openSheets.splice(openSheets.indexOf(id), 1);
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) onClose();
  };

  const offscreen = desktop ? { x: side === "right" ? "100%" : "-100%", y: 0 } : { y: "100%", x: 0 };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="presentation">
          <motion.div
            className="absolute inset-0 bg-ink/80"
            style={desktop ? undefined : { opacity: backdrop }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : label}
            initial={offscreen}
            animate={{ x: 0, y: 0 }}
            exit={{ ...offscreen, transition: { duration: 0.22, ease: DRAWER } }}
            transition={{ duration: 0.42, ease: DRAWER }}
            style={desktop ? undefined : { y }}
            drag={desktop ? false : "y"}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.7 }}
            onDragEnd={onDragEnd}
            className={cn(
              "absolute flex flex-col border-line bg-ink",
              desktop
                ? cn("top-0 h-full", side === "right" ? "right-0 border-l" : "left-0 border-r", wide ? "w-[600px]" : "w-[460px]")
                : "inset-x-0 bottom-0 max-h-[94dvh] overflow-hidden border-t",
            )}
          >
            {!desktop && (
              <div className="absolute inset-x-0 top-0 z-20 flex touch-none justify-center pt-2 pb-3" aria-hidden onPointerDown={startDrag}>
                <span className="h-1 w-12 bg-line-strong" />
              </div>
            )}
            {(title || subtitle) && (
              <div className="flex touch-none items-start justify-between gap-4 border-b border-line px-5 pt-6 pb-4 md:touch-auto md:px-6 md:pt-6" onPointerDown={startDrag}>
                <div className="min-w-0">
                  {title && (
                    <h2 id={titleId} className="display text-[2.2rem] text-paper">
                      {title}
                    </h2>
                  )}
                  {subtitle && <p className="mono mt-2">{subtitle}</p>}
                </div>
                <CloseButton onClose={onClose} label={t.common.close} />
              </div>
            )}
            {bar && !title && (
              <div className="relative z-10 flex h-14 shrink-0 touch-none items-stretch border-b border-line bg-ink md:touch-auto" onPointerDown={startDrag}>
                <div className="flex min-w-0 flex-1 items-stretch">{bar}</div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.common.close}
                  className="cell-btn flex items-center border-l border-line px-4 font-mono text-[11px] tracking-[0.08em] text-paper uppercase hover:bg-card"
                >
                  <span>[ ESC ]</span>
                </button>
              </div>
            )}
            {!title && !subtitle && !bar && (
              <div className="absolute top-3 right-3 z-20">
                <CloseButton onClose={onClose} label={t.common.close} solid />
              </div>
            )}
            <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", !bleed && "px-5 py-5 md:px-6", bleed && "pb-[max(1.5rem,env(safe-area-inset-bottom))]")}>{children}</div>
            {footer && <div className="border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function CloseButton({ onClose, label, solid = false }: { onClose: () => void; label: string; solid?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      className={cn(
        "press grid h-11 shrink-0 place-items-center border px-3 font-mono text-[11px] tracking-[0.08em] uppercase",
        solid ? "border-ink bg-ink text-paper hover:bg-card-2" : "border-line text-mist hover:border-line-strong hover:text-paper",
      )}
    >
      [ ESC ]
    </button>
  );
}
