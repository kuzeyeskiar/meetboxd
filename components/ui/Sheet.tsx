"use client";

import { AnimatePresence, motion, useDragControls, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { useEffect, useId, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMediaQuery } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { IconX } from "./Icons";

const DRAWER = [0.32, 0.72, 0, 1] as const; // iOS sheet curve

/**
 * Bottom sheet on mobile (grab the handle to drag; it dismisses on distance or
 * a flick, and the backdrop fades with it), side drawer on desktop.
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
    if (info.offset.y > 120 || info.velocity.y > 500) onClose();
  };

  const offscreen = desktop ? { x: side === "right" ? "100%" : "-100%", y: 0 } : { y: "100%", x: 0 };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="presentation">
          <motion.div
            className="absolute inset-0 bg-[rgb(5_7_9/0.62)]"
            style={desktop ? undefined : { opacity: backdrop }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : label}
            initial={offscreen}
            animate={{ x: 0, y: 0 }}
            exit={{ ...offscreen, transition: { duration: 0.24, ease: DRAWER } }}
            transition={{ duration: 0.45, ease: DRAWER }}
            style={desktop ? undefined : { y }}
            drag={desktop ? false : "y"}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.7 }}
            onDragEnd={onDragEnd}
            className={cn(
              "absolute flex flex-col bg-ink-2 shadow-[0_-24px_60px_-20px_rgb(2_4_7/0.8)]",
              desktop
                ? cn("top-0 h-full border-line", side === "right" ? "right-0 border-l" : "left-0 border-r", wide ? "w-[560px]" : "w-[440px]")
                : "inset-x-0 bottom-0 max-h-[94dvh] overflow-hidden rounded-t-[1.75rem] border-t border-line",
            )}
          >
            {!desktop && (
              <div className="absolute inset-x-0 top-0 z-20 flex touch-none justify-center pt-2.5 pb-4" aria-hidden onPointerDown={startDrag}>
                <span className="h-1 w-10 rounded-full bg-white/30 shadow-[0_1px_2px_rgb(0_0_0/0.4)]" />
              </div>
            )}
            {(title || subtitle) && (
              <div className="flex touch-none items-start justify-between gap-4 px-6 pt-7 pb-4 md:touch-auto md:pt-8" onPointerDown={startDrag}>
                <div className="min-w-0">
                  {title && (
                    <h2 id={titleId} className="font-serif text-[1.9rem] leading-none text-paper">
                      {title}
                    </h2>
                  )}
                  {subtitle && <p className="mt-2 text-[14px] text-mist">{subtitle}</p>}
                </div>
                <CloseButton onClose={onClose} label={t.common.close} />
              </div>
            )}
            {!title && !subtitle && (
              <div className="absolute top-3 right-3 z-20">
                <CloseButton onClose={onClose} label={t.common.close} glass />
              </div>
            )}
            <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", !bleed && "px-6 pb-6", bleed && "pb-[max(1.5rem,env(safe-area-inset-bottom))]")}>{children}</div>
            {footer && <div className="border-t border-line px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function CloseButton({ onClose, label, glass = false }: { onClose: () => void; label: string; glass?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      className={cn(
        "press -mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-paper/80 hover:text-paper",
        glass ? "glass-light mr-0" : "hover:bg-white/[0.06]",
      )}
    >
      <IconX size={18} />
    </button>
  );
}
