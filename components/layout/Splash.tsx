/** Deterministic loading states. Server-safe (no hooks, no client APIs): they are the static shell. */

export function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink">
      <div className="splash-in flex flex-col items-center gap-3">
        <span className="display text-[3rem] leading-none text-paper">Meetboxd</span>
        <span className="mono">Loading reel</span>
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
      <span className="mono splash-in">Loading reel</span>
    </div>
  );
}
