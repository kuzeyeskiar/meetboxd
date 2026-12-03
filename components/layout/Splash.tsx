/** Deterministic loading states. Server-safe (no hooks, no client APIs): they are the static shell. */

export function Mark({ size = 26, className }: { size?: number; className?: string }) {
  // Two frames side by side: a double feature.
  return (
    <svg width={size} height={(size * 20) / 26} viewBox="0 0 26 20" aria-hidden className={className}>
      <rect x="1" y="1.5" width="11.25" height="17" rx="2" fill="#E8923A" />
      <rect x="14" y="2.25" width="10.25" height="15.5" rx="1.6" fill="none" stroke="#F5F1E8" strokeOpacity=".85" strokeWidth="1.5" />
    </svg>
  );
}

export function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink">
      <div className="splash-in flex flex-col items-center gap-4">
        <Mark size={34} />
        <span className="font-serif text-[1.9rem] leading-none text-paper">Meetboxd</span>
        <noscript>
          <p className="max-w-xs text-center text-sm text-mist">Meetboxd needs JavaScript to run.</p>
        </noscript>
      </div>
    </div>
  );
}

/** Inside the app frame: keep the space, show nothing loud. */
export function PaneFallback() {
  return (
    <div className="grid min-h-0 flex-1 place-items-center" aria-busy="true">
      <Mark size={26} className="splash-in opacity-60" />
    </div>
  );
}
