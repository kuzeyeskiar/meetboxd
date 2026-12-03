"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { formatRelative, useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { personLang } from "@/lib/locale-text";
import { cn, normalize } from "@/lib/utils";
import { Headshot, Portrait } from "../ui/Portrait";
import { Poster } from "../ui/Poster";
import { buttonClass, Mono } from "../ui/primitives";
import { NoConversation } from "./ChatView";

const pad2 = (n: number) => String(n).padStart(2, "0");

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

type ListTab = "all" | "unread" | "double";

export function MatchList() {
  const { t, locale } = useI18n();
  const { matches, messages, profileById, unreadFor, typing } = useStore();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<ListTab>("all");

  const all = matches
    .map((m) => {
      const thread = messages.filter((x) => x.matchId === m.id);
      const last = thread[thread.length - 1];
      const double = m.via === "super" || thread.some((x) => x.kind === "invite");
      return { match: m, profile: profileById(m.profileId), last, double, activity: last?.at ?? m.createdAt };
    })
    .filter((x) => x.profile)
    .sort((a, b) => b.activity.localeCompare(a.activity));
  const q = normalize(query);
  const withMeta = all.filter(
    (x) =>
      (!q || normalize(x.profile!.displayName).includes(q) || normalize(x.profile!.username).includes(q)) &&
      (tab === "all" || (tab === "unread" ? unreadFor(x.match.id) > 0 : x.double)),
  );

  const fresh = withMeta.filter((x) => !x.last);
  const convos = withMeta.filter((x) => x.last);
  const counts: Record<ListTab, number> = { all: all.length, unread: all.filter((x) => unreadFor(x.match.id) > 0).length, double: all.filter((x) => x.double).length };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-16 shrink-0 items-end justify-between border-b border-line px-4 pb-3 sm:px-5">
        <h1 className="display text-[2.4rem] text-paper">{t.matches.title}</h1>
        <Mono className="pb-1">{pad2(all.length)}</Mono>
      </header>

      {all.length > 0 && (
        <div className="shrink-0 border-b border-line">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.matches.searchPh}
            aria-label={t.matches.searchPh}
            className="h-11 w-full bg-ink px-4 text-[15px] text-paper outline-none placeholder:text-dim focus:bg-card sm:px-5"
          />
          <div className="grid grid-cols-[0.8fr_1fr_1.45fr] border-t border-line" role="tablist">
            {(["all", "unread", "double"] as ListTab[]).map((id, i) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "cell-btn relative flex h-11 items-center justify-center gap-1 px-1 font-mono text-[10.5px] tracking-[0.04em] uppercase sm:text-[11px]",
                  i > 0 && "border-l border-line",
                  tab === id ? "text-paper" : "text-mist hover:bg-card hover:text-paper",
                )}
              >
                <span className="truncate">{t.matches.tabs[id]}</span>
                <span className="text-mist tabular-nums">{pad2(counts[id])}</span>
                {tab === id && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-cobalt" aria-hidden />}
              </button>
            ))}
          </div>
        </div>
      )}

      {!all.length ? (
        <EmptyMatches />
      ) : !withMeta.length ? (
        <p className="mono px-4 py-10 sm:px-5">{t.matches.noneHere}</p>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto pb-6">
          {fresh.length > 0 && (
            <section className="border-b border-line">
              <Mono as="h2" className="px-4 pt-4 sm:px-5">
                {t.matches.newMatches}{" // "}{pad2(fresh.length)}
              </Mono>
              <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 py-3 sm:px-5">
                {fresh.map(({ match, profile }) => (
                  <Link key={match.id} href={`/matches/${match.id}`} className="press group w-[96px] shrink-0">
                    <span className="relative block aspect-[3/4] overflow-hidden bg-card-2">
                      <Portrait person={profile!} sizes="96px" ratio={4 / 3} />
                      {unreadFor(match.id) > 0 && <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-cobalt" />}
                      <span className="pointer-events-none absolute inset-0 media-edge" aria-hidden />
                    </span>
                    <span className="mt-2 flex items-baseline justify-between gap-1 font-mono text-[11px] tracking-[0.04em] uppercase">
                      <span lang={personLang(profile!.displayName)} className="truncate text-paper">
                        {profile!.displayName.split(" ")[0]}
                      </span>
                      <span className="text-mist tabular-nums">{t.common.percent(match.score)}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {convos.length > 0 && (
            <section>
              <Mono as="h2" className="px-4 pt-4 pb-2 sm:px-5">
                {t.matches.conversations}{" // "}{pad2(convos.length)}
              </Mono>
              <ul>
                {convos.map(({ match, profile, last }) => {
                  const unread = unreadFor(match.id);
                  const active = pathname === `/matches/${match.id}`;
                  const preview = typing[match.id]
                    ? t.matches.typing
                    : last!.kind === "invite"
                      ? t.matches.sentInvite(last!.invite?.films.map((f) => f.title).join(" + ") ?? "")
                      : last!.kind === "film"
                        ? t.matches.sentFilm(last!.film?.title ?? "")
                        : last!.text;
                  return (
                    <li key={match.id} className="border-t border-line">
                      <Link
                        href={`/matches/${match.id}`}
                        aria-current={active ? "page" : undefined}
                        className={cn("relative flex items-center gap-3.5 px-4 py-3 transition-colors duration-150 sm:px-5", active ? "bg-card" : "hover:bg-card")}
                      >
                        {active && <span className="absolute inset-y-0 left-0 w-1 bg-cobalt" aria-hidden />}
                        <Headshot person={profile!} size={52} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span lang={personLang(profile!.displayName)} className={cn("truncate font-mono text-[13px] tracking-[0.04em] uppercase", unread ? "text-paper" : "text-paper/90")}>
                              {profile!.displayName}
                            </span>
                            <span className="font-mono text-[11px] text-mist tabular-nums">{t.common.percent(match.score)}</span>
                            <span className="ml-auto shrink-0 font-mono text-[11px] text-mist tabular-nums">{formatRelative(last!.at, locale)}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <p className={cn("truncate text-[14px]", unread ? "text-paper" : "text-mist")}>
                              {last!.from === "me" && !typing[match.id] && <span className="text-dim">{t.matches.you}: </span>}
                              {preview}
                            </p>
                            {unread > 0 && (
                              <span className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center bg-cobalt px-1 font-mono text-[11px] text-white tabular-nums" aria-label={t.matches.unread(unread)}>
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
  const films = candidates
    .slice(0, 3)
    .map((c) => c.favorites[0]!)
    .filter(Boolean);
  return (
    <div className="flex flex-1 flex-col justify-end gap-5 px-4 pb-10 sm:px-5">
      <div className="flex gap-2" aria-hidden>
        {films.map((f) => (
          <Poster key={f.id} film={f} className="w-16 opacity-80" sizes="64px" />
        ))}
      </div>
      <Mono>00 / {t.matches.title}</Mono>
      <h2 className="display text-[3.6rem] text-paper">{t.matches.emptyTitle}</h2>
      <p className="max-w-xs text-[15px] leading-relaxed text-mist">{t.matches.emptyBody}</p>
      <Link href="/discover" className={buttonClass("accent", "lg", "self-start")}>
        {t.matches.goDiscover} <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
