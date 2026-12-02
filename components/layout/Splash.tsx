/** Deterministic loading screen — also the prerendered shell. No client APIs. */
export function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink">
      <div className="flex flex-col items-center gap-5">
        <svg width="42" height="30" viewBox="0 0 28 20" aria-hidden className="animate-pulse">
          <rect x="1" y="2" width="12" height="16" rx="2.5" fill="#FF8000" />
          <rect x="15" y="2" width="12" height="16" rx="2.5" fill="#40BCF4" />
          <rect x="11" y="7" width="6" height="6" rx="3" fill="#00E054" />
        </svg>
        <span className="font-serif text-3xl text-paper">Meetboxd</span>
        <noscript>
          <p className="max-w-xs text-center text-sm text-mist">Meetboxd needs JavaScript to run.</p>
        </noscript>
      </div>
    </div>
  );
}
