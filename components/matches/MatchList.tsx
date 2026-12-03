"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatRelative, useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { LanguageToggle } from "../layout/LanguageToggle";
import { Headshot, Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { buttonClass } from "../ui/primitives";
import { NoConversation } from "./ChatView";

/** `/matches`: the list on mobile, the empty conversation pane on desktop (the list lives in the layout). */
export function MatchesIndex() {
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col lg:hidden">
        <MatchList />
      </div>
      <div className="hidden min-h-0 flex-1 flex-col lg:flex">
        <NoConversation />
      </div>
    </>
  );
}

export function MatchList() {
  const { t, locale } = useI18n();
  const { matches, messages, profileById, unreadFor, typing } = useStore();
  const pathname = usePathname();

  const withMeta = matches
    .map((m) => {
      const thread = messages.filter((x) => x.matchId === m.id);
      const last = thread[thread.length - 1];
      return { match: m, profile: profileById(m.profileId), last, activity: last?.at ?? m.createdAt };
    })
    .filter((x) => x.profile)
    .sort((a, b) => b.activity.localeCompare(a.activity));

  const fresh = withMeta.filter((x) => !x.last);
  const convos = withMeta.filter((x) => x.last);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between px-5 lg:h-20 lg:px-7">
        <h1 className="font-serif text-[1.75rem] leading-none lg:text-[2.25rem]">{t.matches.title}</h1>
        <LanguageToggle className="lg:hidden" />
      </header>

      {!withMeta.length ? (
        <EmptyMatches />
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto pb-6">
          {fresh.length > 0 && (
            <section className="mb-6">
              <h2 className="px-5 pb-3 text-[13px] text-mist lg:px-7">{t.matches.newMatches}</h2>
              <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-1 lg:px-7">
                {fresh.map(({ match, profile }) => (
                  <Link key={match.id} href={`/matches/${match.id}`} className="press group w-[92px] shrink-0">
                    <span className="relative block aspect-[3/4] overflow-hidden rounded-2xl bg-card-2">
                      <Portrait person={profile!} sizes="92px" />
                      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" aria-hidden />
                      <span className="absolute bottom-1.5 left-2 text-[11px] text-paper tabular-nums">{t.common.percent(match.score)}</span>
                      {unreadFor(match.id) > 0 && <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-amber shadow-[0_0_0_2px_rgb(11_14_17)]" />}
                      <span className="pointer-events-none absolute inset-0 rounded-[inherit] media-edge" aria-hidden />
                    </span>
                    <span className="mt-1.5 block truncate text-[13px] text-paper">{profile!.displayName.split(" ")[0]}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {convos.length > 0 && (
            <section>
              <h2 className="px-5 pb-1 text-[13px] text-mist lg:px-7">{t.matches.conversations}</h2>
              <ul>
                {convos.map(({ match, profile, last }) => {
                  const unread = unreadFor(match.id);
                  const active = pathname === `/matches/${match.id}`;
                  const preview = typing[match.id] ? t.matches.typing : last!.kind === "film" ? t.matches.sentFilm(last!.film?.title ?? "") : last!.text;
                  return (
                    <li key={match.id}>
                      <Link
                        href={`/matches/${match.id}`}
                        aria-current={active ? "page" : undefined}
                        className={cn("flex items-center gap-3.5 px-5 py-3 transition-colors duration-150 lg:px-7", active ? "bg-white/[0.05]" : "hover:bg-white/[0.025]")}
                      >
                        <Headshot person={profile!} size={52} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className={cn("truncate text-[15px]", unread ? "font-medium text-paper" : "text-paper/90")}>{profile!.displayName}</span>
                            <span className="text-[12px] text-amber tabular-nums">{t.common.percent(match.score)}</span>
                            <span className="ml-auto shrink-0 text-[11.5px] text-dim tabular-nums">{formatRelative(last!.at, locale)}</span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2">
                            <p className={cn("truncate text-[13.5px]", typing[match.id] ? "text-amber" : unread ? "text-paper" : "text-mist")}>
                              {last!.from === "me" && !typing[match.id] && <span className="text-dim">{t.matches.you}: </span>}
                              {preview}
                            </p>
                            {unread > 0 && (
                              <span className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-amber px-1.5 text-[11px] font-semibold text-ink tabular-nums" aria-label={t.matches.unread(unread)}>
                                {unread}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function EmptyMatches() {
  const { t } = useI18n();
  const { candidates } = useStore();
  const films = candidates.slice(0, 3).map((c) => c.favorites[0]!).filter(Boolean);
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 pb-16 text-center">
      <div className="mb-7 flex -space-x-4" aria-hidden>
        {films.map((f, i) => (
          <Poster key={f.id} film={f} className={cn("w-14", i === 1 ? "z-10 -translate-y-1" : "opacity-70")} sizes="56px" />
        ))}
      </div>
      <h2 className="font-serif text-[2rem] italic">{t.matches.emptyTitle}</h2>
      <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-mist">{t.matches.emptyBody}</p>
      <Link href="/discover" className={buttonClass("primary", "md", "mt-7")}>
        {t.matches.goDiscover}
      </Link>
    </div>
  );
}
