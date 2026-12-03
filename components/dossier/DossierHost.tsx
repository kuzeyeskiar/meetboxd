"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useSyncExternalStore } from "react";
import { useDossier, type DossierEntry } from "@/lib/dossier";
import { useI18n } from "@/lib/i18n";
import { filmTitle, filmTitleLang, personLang } from "@/lib/locale-text";
import { useStore } from "@/lib/store";
import { ProfileDetail } from "../discover/ProfileDetail";
import { Sheet } from "../ui/Sheet";
import { AuteurDossier } from "./AuteurDossier";
import { FilmDossier } from "./FilmDossier";

const subscribe = () => () => undefined;

/** The single dossier sheet. Mounted once in the app providers; renders nothing on the server. */
export function DossierHost() {
  const browser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { stack, open, back, close } = useDossier();
  const { t, locale } = useI18n();
  const { profileById } = useStore();
  const crumb = (e: DossierEntry) => {
    if (e.kind === "film") {
      const title = filmTitle(e.film, locale);
      return title.length > 22 ? `${title.slice(0, 21)}…` : title;
    }
    if (e.kind === "auteur") return e.name;
    return profileById(e.id)?.displayName ?? "";
  };
  const crumbLang = (e: DossierEntry) => (e.kind === "film" ? filmTitleLang(e.film, locale) : personLang(e.kind === "auteur" ? e.name : (profileById(e.id)?.displayName ?? "")));
  const top = stack[stack.length - 1];
  if (!browser) return null;
  return (
    <Sheet
      open={open}
      onClose={close}
      wide
      bleed
      label={top ? `${top.kind === "auteur" ? t.auteur.dossier : t.film.dossier}: ${crumb(top)}` : t.film.dossier}
      bar={
        <>
          {stack.length > 1 && (
            <button type="button" onClick={back} className="cell-btn flex items-center border-r border-line px-4 font-mono text-[11px] tracking-[0.08em] text-paper uppercase hover:bg-card">
              <span>[ ← {t.film.back} ]</span>
            </button>
          )}
          <span className="mono flex min-w-0 items-center px-4 text-[11px]">
            <span className="truncate">
              {stack.map((e, i) => (
                <span key={i} className={i === stack.length - 1 ? "text-paper" : undefined}>
                  {i > 0 && <span className="text-dim"> / </span>}
                  <span lang={crumbLang(e)}>{crumb(e)}</span>
                </span>
              ))}
            </span>
          </span>
        </>
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {top && (
          <motion.div key={`${stack.length}:${keyOf(top)}`} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.2 }}>
            <Entry entry={top} />
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  );
}

function Entry({ entry }: { entry: DossierEntry }) {
  const { profileById, compat } = useStore();
  if (entry.kind === "film") return <FilmDossier film={entry.film} />;
  if (entry.kind === "auteur") return <AuteurDossier name={entry.name} />;
  const p = profileById(entry.id);
  return p ? <ProfileDetail profile={p} compat={compat(p.id)} /> : null;
}

const keyOf = (e: DossierEntry) => (e.kind === "film" ? e.film.id : e.kind === "auteur" ? e.name : e.id);
