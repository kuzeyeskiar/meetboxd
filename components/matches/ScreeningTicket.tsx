"use client";

import { useI18n } from "@/lib/i18n";
import { buildIcs, downloadIcs, icsFilename } from "@/lib/ics";
import { formatWhen, ticketNumber, totalRuntime } from "@/lib/invite";
import { filmTitle, personLang, textLang } from "@/lib/locale-text";
import type { Message, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FilmButton } from "../dossier/FilmButton";
import { Poster } from "../ui/Poster";
import { captionLang, filmCaption, FilmTitle } from "../ui/primitives";

/**
 * SCREENING TICKET: a 35mm-programme stub in chat. Posters, the programme,
 * format / when / runtime cells, the note, and two cells of action:
 * `[ ACCEPT SCREENING ]` (a toggle, for invites you receive) and `[ DOWNLOAD .ICS ]`.
 */
export function ScreeningTicket({ message, me, them, onToggleAccept }: { message: Message; me: Profile; them: Profile; onToggleAccept: () => void }) {
  const { t, locale } = useI18n();
  const invite = message.invite!;
  const mine = message.from === "me";
  const accepted = invite.status === "accepted";
  const when = formatWhen(invite.when, locale);
  const titles = invite.films.map((f) => filmTitle(f, locale)).join(" + ");
  const place = invite.format === "cinema" ? invite.venue || t.invite.formats.cinema : invite.venue || t.invite.locations[invite.format];

  const ics = () => {
    const summary = invite.films.length > 1 ? t.invite.summary(titles) : t.invite.summarySingle(titles);
    const text = buildIcs(invite, message.id, { summary, location: place, description: t.invite.icsWith(me.displayName, them.displayName) });
    downloadIcs(text, icsFilename(invite));
  };

  const status = mine ? (accepted ? t.invite.theyAccepted(them.displayName.split(" ")[0]!) : t.invite.youInvited(them.displayName.split(" ")[0]!)) : t.invite.sentBy(them.displayName.split(" ")[0]!);

  return (
    <article className={cn("w-[min(360px,86vw)] border bg-ink", mine ? "border-cobalt" : "border-line-strong")} aria-label={t.invite.preview(titles)}>
      {/* Header stub */}
      <header className={cn("flex items-stretch justify-between font-mono text-[10.5px] tracking-[0.06em] uppercase", mine || accepted ? "bg-cobalt text-white" : "border-b border-line text-paper")}>
        <span className="flex items-center px-3 py-2">
          {t.invite.ticket} {"// "}
          {invite.films.length > 1 ? t.invite.doubleBill : t.invite.single}
        </span>
        <span className={cn("flex items-center border-l px-3 tabular-nums", mine || accepted ? "border-white/30" : "border-line")}>No. {ticketNumber(message.id)}</span>
      </header>

      {/* Posters + ADMIT TWO stub */}
      <div className="grid grid-cols-[1fr_auto] border-b border-line">
        <div className={cn("grid gap-2 p-3", invite.films.length > 1 ? "grid-cols-2" : "grid-cols-2")}>
          {invite.films.map((f) => (
            <FilmButton key={f.id} film={f}>
              <Poster film={f} sizes="140px" />
            </FilmButton>
          ))}
        </div>
        <div className="flex w-12 items-center justify-center border-l border-dashed border-line-strong">
          <span className="display rotate-180 text-[1.15rem] tracking-[0.04em] text-paper [writing-mode:vertical-rl]">{t.invite.admit}</span>
        </div>
      </div>

      {/* Programme */}
      <ol className="border-b border-line">
        {invite.films.map((f, i) => (
          <li key={f.id} className={cn("flex items-baseline gap-2.5 px-3 py-2", i > 0 && "border-t border-line")}>
            <span className="font-mono text-[10.5px] text-mist tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <span className="min-w-0">
              <span className="display block text-[1.35rem] text-paper">
                <FilmTitle film={f} />
              </span>
              <span className="mono block truncate text-[10.5px]">
                <span lang={captionLang(f)}>{filmCaption(f)}</span>
                {f.runtime ? ` · ${t.common.minutes(f.runtime)}` : ""}
              </span>
            </span>
          </li>
        ))}
      </ol>

      {/* Format / when / runtime */}
      <dl className="grid grid-cols-3 border-b border-line font-mono text-[10.5px] uppercase">
        <div className="min-w-0 px-3 py-2">
          <dt className="tracking-[0.06em] text-mist">{t.invite.format}</dt>
          <dd className="mt-1 tracking-[0.04em] text-paper">{t.invite.formats[invite.format]}</dd>
        </div>
        <div className="min-w-0 border-l border-line px-3 py-2">
          <dt className="tracking-[0.06em] text-mist">{t.invite.when}</dt>
          <dd className="mt-1 tracking-[0.04em] text-paper tabular-nums">
            {when.day}
            <br />
            {when.time}
          </dd>
        </div>
        <div className="min-w-0 border-l border-line px-3 py-2">
          <dt className="tracking-[0.06em] text-mist">{t.invite.runtime}</dt>
          <dd className="mt-1 tracking-[0.04em] text-paper tabular-nums">{t.common.minutes(totalRuntime(invite.films))}</dd>
        </div>
      </dl>
      {place && (
        <p lang={invite.venue ? textLang(invite.venue) : undefined} className="border-b border-line px-3 py-2 font-mono text-[11px] tracking-[0.04em] text-paper uppercase">
          {place}
        </p>
      )}
      {invite.note && <p className="border-b border-line px-3 py-2.5 text-[14px] leading-snug text-paper">“{invite.note}”</p>}

      {/* Status + actions */}
      <p className="flex items-center gap-2 border-b border-line px-3 py-2 font-mono text-[10.5px] tracking-[0.06em] uppercase">
        <span className={cn("h-2 w-2 shrink-0", accepted ? "bg-cobalt" : "border border-mist")} aria-hidden />
        <span className={accepted ? "text-paper" : "text-mist"}>{accepted ? t.invite.accepted : t.invite.pending}</span>
        <span lang={personLang(them.displayName)} className="ml-auto truncate text-mist">
          {status}
        </span>
      </p>
      <div className="grid grid-cols-2">
        {mine ? (
          <span className={cn("flex min-h-12 items-center justify-center px-2 text-center font-mono text-[10.5px] tracking-[0.06em] uppercase", accepted ? "bg-cobalt text-white" : "text-mist")}>
            {accepted ? `✓ ${t.invite.accepted}` : t.invite.pending}
          </span>
        ) : (
          <button
            type="button"
            onClick={onToggleAccept}
            aria-pressed={accepted}
            className={cn("cell-btn flex min-h-12 items-center justify-center px-2 text-center", accepted ? "bg-cobalt text-white hover:bg-cobalt-hover" : "bg-paper text-ink hover:bg-white")}
          >
            <span className="font-mono text-[10.5px] tracking-[0.06em] uppercase">{accepted ? t.invite.acceptedYou : `[ ${t.invite.accept} ]`}</span>
          </button>
        )}
        <button type="button" onClick={ics} className="cell-btn flex min-h-12 items-center justify-center border-l border-line px-2 text-center text-paper hover:bg-card">
          <span className="font-mono text-[10.5px] tracking-[0.06em] uppercase">[ {t.invite.ics} ]</span>
        </button>
      </div>
    </article>
  );
}
