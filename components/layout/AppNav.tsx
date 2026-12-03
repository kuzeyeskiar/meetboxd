"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useChrome, useDeck } from "@/lib/chrome";
import { activeFilterCount } from "@/lib/filters";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cityLabel } from "@/lib/locale-text";
import { cn } from "@/lib/utils";
import { Logo } from "../ui/primitives";
import { LanguageToggle } from "./LanguageToggle";

const pad = (n: number) => String(n).padStart(2, "0");

function useNav() {
  const { t } = useI18n();
  const { matches, totalUnread } = useStore();
  const deck = useDeck();
  const pathname = usePathname();
  return [
    { href: "/discover", label: t.nav.discover, count: pad(deck.length), unread: 0 },
    { href: "/archive", label: t.nav.archive, count: null, unread: 0 },
    { href: "/matches", label: t.nav.matches, count: pad(matches.length), unread: totalUnread },
    { href: "/profile", label: t.nav.profile, count: null, unread: 0 },
  ].map((n) => ({ ...n, active: pathname === n.href || pathname.startsWith(`${n.href}/`) }));
}

/** `[ FILTERS: ISTANBUL · ALL MODES · 2 GENRES ]` */
function useFilterSummary() {
  const { t, locale } = useI18n();
  const { filters } = useStore();
  const parts: string[] = [];
  if (filters.city && filters.city !== "any") parts.push(cityLabel(filters.city, locale));
  parts.push(filters.mode === "any" ? t.filters.allModes : t.modes[filters.mode]);
  if (filters.genres.length) parts.push(t.filters.genresCount(filters.genres.length));
  if (filters.minScore) parts.push(`${t.common.percent(filters.minScore)}+`);
  if (filters.eras.length + filters.vibes.length) parts.push(t.filters.moreCount(filters.eras.length + filters.vibes.length));
  return { text: parts.slice(0, 3).join(" · "), active: activeFilterCount(filters) > 0, count: activeFilterCount(filters) };
}

export function TopNav() {
  const nav = useNav();
  const { t } = useI18n();
  const pathname = usePathname();
  const { setFiltersOpen } = useChrome();
  const summary = useFilterSummary();
  const onDiscover = pathname === "/discover";

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-stretch border-b border-line bg-ink lg:grid lg:h-[72px] lg:grid-cols-[1fr_auto_1fr]">
      <Link href="/" className="press flex min-w-0 items-center px-3 sm:px-4 lg:px-5" aria-label="Meetboxd">
        <Logo className="text-[1.7rem] lg:text-[2.15rem]" />
      </Link>

      {/* Desktop tabs */}
      <nav className="hidden items-stretch lg:flex" aria-label={t.nav.main}>
        {nav.map(({ href, label, count, unread, active }, i) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "cell-btn relative flex items-center px-4 font-mono text-[13px] tracking-[0.06em] uppercase xl:px-6",
              i > 0 && "border-l border-line",
              active ? "text-paper" : "text-mist hover:bg-card hover:text-paper",
            )}
          >
            <span className="tabular-nums">
              [ {label}
              {count !== null && ` · ${count}`} ]
            </span>
            {unread > 0 && <span className="ml-2 h-1.5 w-1.5 bg-cobalt" aria-label={t.matches.unread(unread)} />}
            {active && <span className="absolute inset-x-0 bottom-0 h-1 bg-cobalt" aria-hidden />}
          </Link>
        ))}
      </nav>

      <div className="ml-auto flex items-stretch lg:ml-0 lg:justify-end">
        {onDiscover && (
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className={cn(
              "cell-btn flex items-center border-l border-line px-2 font-mono text-[11px] tracking-[0.02em] whitespace-nowrap uppercase sm:px-4 sm:text-[12px] sm:tracking-[0.04em] lg:px-5 lg:text-[13px] lg:tracking-[0.06em]",
              summary.active ? "text-paper" : "text-mist hover:text-paper",
              "hover:bg-card",
            )}
          >
            <span className="lg:hidden">
              [ {t.nav.filters}
              {summary.count > 0 && <span className="text-paper tabular-nums"> · {summary.count}</span>} ]
            </span>
            <span className="hidden max-w-[22rem] truncate lg:inline">
              [ {t.nav.filters}: <span className="text-paper">{summary.text}</span> ]
            </span>
          </button>
        )}
        <div className="flex items-center border-l border-line px-1 sm:px-2.5 lg:px-4">
          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}

export function TabBar() {
  const nav = useNav();
  const { t } = useI18n();
  return (
    <nav className="relative z-30 grid shrink-0 grid-cols-4 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label={t.nav.main}>
      {nav.map(({ href, label, count, unread, active }, i) => (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "cell-btn relative flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-1 font-mono text-[10.5px] leading-none tracking-[0.04em] uppercase sm:text-[11px] sm:tracking-[0.06em]",
            i > 0 && "border-l border-line",
            active ? "text-paper" : "text-mist",
          )}
        >
          {active && <span className="absolute inset-x-0 top-0 h-[3px] bg-cobalt" aria-hidden />}
          <span className="max-w-full truncate">{label}</span>
          {(count !== null || unread > 0) && (
            <span className="flex items-center gap-1 text-[10px] text-mist tabular-nums">
              {count}
              {unread > 0 && <span className="h-1.5 w-1.5 bg-cobalt" aria-label={t.matches.unread(unread)} />}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
