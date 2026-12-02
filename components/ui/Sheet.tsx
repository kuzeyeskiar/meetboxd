"use client";

import { AnimatePresence, motion, useDragControls, type PanInfo } from "framer-motion";
import { useEffect, useId, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMediaQuery } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { IconX } from "./Icons";

/**
 * Bottom sheet on mobile (drag down to dismiss), side drawer on desktop.
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  side = "right",
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  side?: "right" | "left";
  wide?: boolean;
}) {
  const desktop = useMediaQuery("(min-width: 768px)");
  const { t } = useI18n();
  const titleId = useId();
  const dragControls = useDragControls();
  const startDrag = (e: ReactPointerEvent) => {
    if (!desktop) dragControls.start(e);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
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
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  const offscreen = desktop ? { x: side === "right" ? "100%" : "-100%", y: 0 } : { y: "100%", x: 0 };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="presentation">
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            initial={offscreen}
            animate={{ x: 0, y: 0 }}
            exit={offscreen}
            transition={{ type: "spring", stiffness: 380, damping: 38, mass: 0.9 }}
            drag={desktop ? false : "y"}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
            className={cn(
              "absolute flex flex-col bg-ink-2 shadow-2xl",
              desktop
                ? cn("top-0 h-full border-line", side === "right" ? "right-0 border-l" : "left-0 border-r", wide ? "w-[560px]" : "w-[440px]")
                : "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-3xl border-t border-line",
            )}
          >
            {!desktop && (
              <div className="flex touch-none justify-center pt-3 pb-1" aria-hidden onPointerDown={startDrag}>
                <span className="h-1 w-10 rounded-full bg-white/20" />
              </div>
            )}
            {(title || subtitle) && (
              <div className="flex touch-none items-start justify-between gap-4 px-6 pt-4 pb-4 md:touch-auto md:pt-7" onPointerDown={startDrag}>
                <div className="min-w-0">
                  {title && (
                    <h2 id={titleId} className="font-serif text-[1.9rem] leading-none text-paper">
                      {title}
                    </h2>
                  )}
                  {subtitle && <p className="mt-2 text-sm text-mist">{subtitle}</p>}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.common.close}
                  className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-mist transition-colors hover:bg-white/5 hover:text-paper"
                >
                  <IconX />
                </button>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
              {children}
            </div>
            {footer && <div className="border-t border-line px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
