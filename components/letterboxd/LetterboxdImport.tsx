"use client";

import { motion } from "framer-motion";
import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { genreLabel } from "@/data/taxonomy";
import { useI18n } from "@/lib/i18n";
import { DEMO_EXPORT_NAME, buildDemoExportZip } from "@/lib/letterboxd/demo";
import {
  LetterboxdImportError,
  extractTaste,
  fromBrowserFiles,
  readLetterboxdFiles,
  resolveImportFilms,
  type InputFile,
  type LetterboxdImport,
} from "@/lib/letterboxd/importer";
import { upper } from "@/lib/locale-text";
import { searchFilms } from "@/lib/tmdb";
import type { Film } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Poster } from "../ui/Poster";
import { FilmTitle, Mono, PersonName, Stars } from "../ui/primitives";

type Phase = { kind: "idle" } | { kind: "working"; lines: string[] } | { kind: "done"; lines: string[]; result: LetterboxdImport } | { kind: "error"; lines: string[]; message: string };

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * IMPORT LETTERBOXD: a drop zone, a demo export, and a monospace readout of
 * every step (read → parse → map → resolve posters). The parent decides what
 * "apply" means (fill the onboarding draft, or update the saved profile).
 */
export function LetterboxdImportPanel({ onApply, applyLabel }: { onApply: (result: LetterboxdImport) => void; applyLabel?: string }) {
  const { t } = useI18n();
  const L = t.letterboxd;
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const busy = phase.kind === "working";

  const run = async (files: InputFile[], label: string) => {
    const lines: string[] = [];
    const push = (line: string, replaceLast = false) => {
      if (replaceLast) lines[lines.length - 1] = line;
      else lines.push(line);
      setPhase({ kind: "working", lines: [...lines] });
    };
    try {
      // File names are English-cased up front, so the Turkish UI can't dot their i's.
      push(L.step.reading(upper(label, "en")));
      const data = await readLetterboxdFiles(files);
      const draft = extractTaste(data);
      push(L.step.parsed(draft.stats.diary, draft.stats.ratings, draft.stats.watchlist));
      push(L.step.mapped(draft.stats.favorites, draft.stats.directors, draft.stats.matched));
      push(L.step.resolving(0, 0));
      const result = await resolveImportFilms(
        draft,
        async (title) => (await searchFilms(title)).films,
        (done, total) => push(L.step.resolving(done, total), true),
      );
      push(L.step.ready);
      setPhase({ kind: "done", lines: [...lines], result });
    } catch (err) {
      const code = err instanceof LetterboxdImportError ? err.code : null;
      setPhase({ kind: "error", lines: [...lines], message: code ? L.errors[code] : L.errors.generic });
    }
  };

  const onFiles = async (list: FileList | null | undefined) => {
    const files = list ? [...list] : [];
    if (!files.length) return setPhase({ kind: "error", lines: [], message: L.errors.empty });
    await run(await fromBrowserFiles(files), files.length === 1 ? files[0]!.name : `${files.length} × .csv`);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!busy) void onFiles(e.dataTransfer.files);
  };

  const loadDemo = async () => run([{ name: DEMO_EXPORT_NAME, data: await buildDemoExportZip() }], DEMO_EXPORT_NAME);

  return (
    <div className="flex flex-col">
      {phase.kind !== "done" && (
        <>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn("flex min-h-44 flex-col justify-between gap-6 border p-4 transition-colors duration-150 sm:p-5", dragging ? "border-cobalt bg-card" : "border-line")}
          >
            <p className="display text-[1.9rem] text-paper sm:text-[2.3rem]">{dragging ? L.dropActive : L.drop}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => input.current?.click()}
                className="press inline-flex h-11 items-center bg-paper px-4 font-mono text-[12px] tracking-[0.08em] text-ink uppercase hover:bg-white disabled:opacity-40"
              >
                [ {L.choose} ]
              </button>
              <span lang="en" className="mono text-[11px]">
                .zip · profile.csv · ratings.csv · diary.csv · watchlist.csv · likes/films.csv
              </span>
            </div>
            <input ref={input} type="file" accept=".zip,.csv,application/zip,text/csv" multiple className="hidden" onChange={(e) => void onFiles(e.target.files)} />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void loadDemo()}
            className="cell-btn -mt-px flex h-14 items-center justify-center border border-cobalt bg-cobalt px-4 text-white hover:bg-cobalt-hover disabled:opacity-60"
          >
            <span className="font-mono text-[12px] tracking-[0.08em] uppercase sm:text-[13px]">[ {L.demo} ]</span>
          </button>
          <p className="mt-3 text-[13px] leading-snug text-mist">
            {L.howTo}{" "}
            <a href="https://letterboxd.com/settings/data/" target="_blank" rel="noopener noreferrer" className="text-paper underline-offset-4 hover:underline">
              {L.howToLink} ↗
            </a>
          </p>
        </>
      )}

      {phase.kind !== "idle" && <Readout lines={phase.lines} working={busy} error={phase.kind === "error" ? phase.message : undefined} />}

      {phase.kind === "done" && (
        <>
          <ImportSummary result={phase.result} />
          <div className="sticky bottom-0 mt-5 grid grid-cols-[auto_1fr] border border-line bg-ink">
            <button type="button" onClick={() => setPhase({ kind: "idle" })} className="cell-btn flex h-14 items-center border-r border-line px-4 font-mono text-[12px] tracking-[0.06em] text-paper uppercase hover:bg-card">
              <span>[ {L.again} ]</span>
            </button>
            <button type="button" onClick={() => onApply(phase.result)} className="cell-btn flex h-14 items-center justify-center bg-cobalt px-4 text-white hover:bg-cobalt-hover">
              <span className="display text-[1.5rem] whitespace-nowrap sm:text-[1.8rem]">
                {applyLabel ?? L.apply} <span aria-hidden>→</span>
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Readout({ lines, working, error }: { lines: string[]; working: boolean; error?: string }) {
  return (
    <ol className="mt-5 border border-line" aria-live="polite">
      {lines.map((line, i) => (
        <motion.li
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
          className={cn("flex items-center gap-3 px-3 py-2.5 font-mono text-[11.5px] tracking-[0.05em] uppercase tabular-nums sm:text-[12px]", i > 0 && "border-t border-line")}
        >
          <span className="text-mist">{pad2(i + 1)} /</span>
          <span className="min-w-0 flex-1 text-paper">{line}</span>
          {working && i === lines.length - 1 && <span className="h-2 w-2 shrink-0 animate-pulse bg-cobalt" aria-hidden />}
        </motion.li>
      ))}
      {error && (
        <li className={cn("border-l-2 border-cobalt px-3 py-2.5 font-mono text-[12px] text-paper", lines.length > 0 && "border-t border-t-line")} role="alert">
          {error}
        </li>
      )}
    </ol>
  );
}

/** What the import found, in the dossier's own grammar. */
export function ImportSummary({ result }: { result: LetterboxdImport }) {
  const { t, locale } = useI18n();
  const R = t.letterboxd.result;
  return (
    <div className="mt-5 flex flex-col border border-line">
      <Section label={`${R.favorites} // ${pad2(result.favorites.length)}`}>
        <PosterRow films={result.favorites} cols={4} />
        {result.warnings.includes("favorites-inferred") && <p className="mt-3 text-[13px] leading-snug text-mist">{R.inferred}</p>}
      </Section>
      {result.topFive.length > 0 && (
        <Section label={`${R.topFive} // ${pad2(result.topFive.length)}`}>
          <PosterRow films={result.topFive} cols={5} />
        </Section>
      )}
      {result.lastWatched && (
        <Section label={R.lastWatched}>
          <div className="flex items-center gap-4">
            <Poster film={result.lastWatched.film} className="w-14" sizes="56px" />
            <div className="min-w-0">
              <p className="display text-[1.6rem] text-paper">
                <FilmTitle film={result.lastWatched.film} />
              </p>
              <Stars rating={result.lastWatched.rating} className="mt-1 text-[17px]" />
            </div>
          </div>
        </Section>
      )}
      {result.watchlist.length > 0 && (
        <Section label={`${R.watchlist} // ${pad2(result.watchlist.length)}`}>
          <PosterRow films={result.watchlist} cols={8} />
        </Section>
      )}
      <div className="grid grid-cols-2">
        <Section label={R.directors} className="border-r border-line">
          {result.directors.length ? (
            <ul className="flex flex-col gap-1 font-mono text-[12px] tracking-[0.04em] text-paper uppercase">
              {result.directors.map((d) => (
                <li key={d}>
                  <PersonName name={d} />
                </li>
              ))}
            </ul>
          ) : (
            <Mono>{R.none}</Mono>
          )}
        </Section>
        <Section label={R.genres}>
          <p className="font-mono text-[12px] tracking-[0.04em] text-paper uppercase">{result.genres.map((g) => genreLabel(g, locale)).join(" · ") || R.none}</p>
        </Section>
      </div>
    </div>
  );
}

function Section({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border-t border-line px-3 py-3 first:border-t-0 sm:px-4", className)}>
      <Mono as="h3" className="text-[11.5px]">
        {label}
      </Mono>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

function PosterRow({ films, cols }: { films: Film[]; cols: number }) {
  return (
    <ul className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(4, Math.min(cols, 8))}, minmax(0, 1fr))` }}>
      {films.map((f) => (
        <li key={f.id} title={`${f.title} (${f.year})`}>
          <Poster film={f} sizes="96px" />
        </li>
      ))}
    </ul>
  );
}
