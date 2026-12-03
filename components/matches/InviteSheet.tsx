"use client";

import { useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { textLang } from "@/lib/locale-text";
import { draftInvite, FORMATS, inviteSuggestions, parseLocalIso, toLocalIso, totalRuntime, venuesFor } from "@/lib/invite";
import type { Film, Profile, ScreeningInvite } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FilmPicker } from "../onboarding/FilmPicker";
import { Poster } from "../ui/Poster";
import { Sheet } from "../ui/Sheet";
import { captionLang, FilmCaption, FilmTitle, Mono } from "../ui/primitives";

/** Compose a Screening Invite: the double bill, the format, where and when, a note. */
export function InviteSheet({ open, onClose, me, them, onSend }: { open: boolean; onClose: () => void; me: Profile; them: Profile; onSend: (invite: ScreeningInvite) => void }) {
  const { t } = useI18n();
  return (
    <Sheet open={open} onClose={onClose} wide title={t.invite.title} subtitle={t.invite.subtitle}>
      {open && <InviteForm me={me} them={them} onSend={onSend} />}
    </Sheet>
  );
}

function InviteForm({ me, them, onSend }: { me: Profile; them: Profile; onSend: (invite: ScreeningInvite) => void }) {
  const { t } = useI18n();
  const [invite, setInvite] = useState<ScreeningInvite>(() => draftInvite(me, them));
  const [picking, setPicking] = useState<number | null>(null);
  const set = <K extends keyof ScreeningInvite>(k: K, v: ScreeningInvite[K]) => setInvite((x) => ({ ...x, [k]: v }));
  const date = invite.when.slice(0, 10);
  const time = invite.when.slice(11, 16);
  const venues = venuesFor(them.city);

  const setFilm = (slot: number, film: Film) => {
    const films = [...invite.films];
    films[slot] = film;
    set("films", films.slice(0, 2));
    setPicking(null);
  };

  if (picking !== null) {
    return (
      <div className="flex flex-col gap-4">
        <button type="button" onClick={() => setPicking(null)} className="press self-start font-mono text-[12px] tracking-[0.06em] text-paper uppercase underline-offset-4 hover:underline">
          [ ← {t.common.back} ]
        </button>
        <FilmPicker onSelect={(f) => setFilm(picking, f)} selected={invite.films} suggestions={inviteSuggestions(me, them)} suggestionsLabel={t.chat.sharedPicks} />
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <Block index="01" label={`${t.invite.films} // ${t.common.minutes(totalRuntime(invite.films))}`}>
        <div className="grid grid-cols-2 gap-3">
          {[0, 1].map((slot) => {
            const f = invite.films[slot];
            return (
              <div key={slot} className="min-w-0">
                <Mono className="mb-2 text-[11px]">{slot === 0 ? t.invite.yours : t.invite.theirs}</Mono>
                {f ? (
                  <div>
                    <button type="button" onClick={() => setPicking(slot)} className="press block w-full text-left" aria-label={`${t.onboarding.fields.change}: ${f.title}`}>
                      <Poster film={f} sizes="200px" />
                    </button>
                    <p className="display mt-2 text-[1.4rem] text-paper">
                      <FilmTitle film={f} />
                    </p>
                    <p lang={captionLang(f)} className="mono mt-0.5 truncate text-[10.5px]">
                      <FilmCaption film={f} />
                    </p>
                    {slot === 1 && (
                      <button type="button" onClick={() => set("films", invite.films.slice(0, 1))} className="press mt-2 font-mono text-[11px] tracking-[0.06em] text-mist uppercase hover:text-paper">
                        [ {t.invite.removeSecond} ]
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPicking(slot)}
                    className="press grid aspect-[2/3] w-full place-items-center border border-dashed border-line-strong font-mono text-[11px] tracking-[0.06em] text-mist uppercase hover:border-cobalt hover:text-paper"
                  >
                    {t.invite.addSecond}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Block>

      <Block index="02" label={t.invite.format}>
        <div role="radiogroup" className="grid grid-cols-3 border border-line">
          {FORMATS.map((f, i) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={invite.format === f}
              onClick={() => setInvite((x) => ({ ...x, format: f, venue: f === "cinema" ? (x.venue && venues.includes(x.venue) ? x.venue : venues[0]) : "" }))}
              className={cn("cell-btn flex min-h-20 flex-col justify-between p-3 text-left", i > 0 && "border-l border-line", invite.format === f ? "bg-cobalt text-white" : "text-paper hover:bg-card")}
            >
              <span className="display text-[1.6rem]">{t.invite.formats[f]}</span>
              <span className={cn("text-[12px] leading-snug", invite.format === f ? "text-white/85" : "text-mist")}>{t.invite.formatHints[f]}</span>
            </button>
          ))}
        </div>
      </Block>

      <Block index="03" label={t.invite.venue}>
        {invite.format === "cinema" && (
          <div className="mb-3 flex flex-wrap gap-2">
            {venues.map((v) => (
              <button
                key={v}
                type="button"
                lang={textLang(v)}
                aria-pressed={invite.venue === v}
                onClick={() => set("venue", v)}
                className={cn("press inline-flex h-10 items-center border px-3 font-mono text-[11px] tracking-[0.04em] uppercase", invite.venue === v ? "border-cobalt bg-cobalt text-white" : "border-line text-mist hover:border-line-strong hover:text-paper")}
              >
                {v}
              </button>
            ))}
          </div>
        )}
        <input className="field" value={invite.venue ?? ""} onChange={(e) => set("venue", e.target.value.slice(0, 80))} placeholder={t.invite.venuePh} aria-label={t.invite.venue} />
      </Block>

      <Block index="04" label={t.invite.when}>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="mono text-[11px]">{t.invite.date}</span>
            <input
              type="date"
              className="field tabular-nums"
              value={date}
              min={toLocalIso(new Date()).slice(0, 10)}
              onChange={(e) => e.target.value && set("when", `${e.target.value}T${time}`)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="mono text-[11px]">{t.invite.time}</span>
            <input type="time" className="field tabular-nums" value={time} step={900} onChange={(e) => e.target.value && set("when", `${date}T${e.target.value}`)} />
          </label>
        </div>
      </Block>

      <Block index="05" label={t.invite.note} last>
        <input className="field" value={invite.note ?? ""} onChange={(e) => set("note", e.target.value.slice(0, 140))} placeholder={t.invite.notePh} aria-label={t.invite.note} />
      </Block>

      <button
        type="button"
        disabled={!invite.films.length || Number.isNaN(parseLocalIso(invite.when).getTime())}
        onClick={() => onSend({ ...invite, venue: invite.venue?.trim() || undefined, note: invite.note?.trim() || undefined })}
        className="cell-btn sticky bottom-0 -mx-5 -mb-5 flex h-16 items-center justify-center bg-cobalt text-white hover:bg-cobalt-hover disabled:opacity-50 md:-mx-6"
      >
        <span className="display text-[1.8rem]">
          {t.invite.send} <span aria-hidden>→</span>
        </span>
      </button>
    </div>
  );
}

function Block({ index, label, children, last = false }: { index: string; label: string; children: ReactNode; last?: boolean }) {
  return (
    <section className={cn("-mx-5 px-5 py-5 first:pt-1 md:-mx-6 md:px-6", !last && "border-b border-line")}>
      <Mono as="h3" className="mb-3 text-[12px]">
        {index} / {label}
      </Mono>
      {children}
    </section>
  );
}
