"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { backupFilename, BackupError, parseBackup, serializeBackup } from "@/lib/backup";
import { useI18n } from "@/lib/i18n";
import { applyImportToProfile } from "@/lib/letterboxd/apply";
import { cityLabel } from "@/lib/locale-text";
import { renderDossierCard, saveCanvas } from "@/lib/share-card";
import { useStore } from "@/lib/store";
import { fetchProvider, knownProvider } from "@/lib/tmdb";
import { lt } from "@/lib/utils";
import { ProfileCard } from "../discover/ProfileCard";
import { ProfileDetail } from "../discover/ProfileDetail";
import { LetterboxdImportPanel } from "../letterboxd/LetterboxdImport";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { Sheet } from "../ui/Sheet";
import { Button, buttonClass, Mono, modeText } from "../ui/primitives";
import { ProfileEditor } from "./ProfileEditor";

const pad2 = (n: number) => String(n).padStart(2, "0");

export function ProfileView() {
  const { t } = useI18n();
  const router = useRouter();
  const { profile, swipes, matches, resetSwipes, clearAll, backend, saveProfile } = useStore();
  const [detail, setDetail] = useState(false);
  const [confirm, setConfirm] = useState<"reset" | "delete" | null>(null);
  const [resetDone, setResetDone] = useState(false);
  const [provider, setProvider] = useState(knownProvider);
  const [importOpen, setImportOpen] = useState(false);
  const [importNote, setImportNote] = useState(false);

  useEffect(() => {
    if (provider) return;
    let alive = true;
    fetchProvider().then((p) => alive && setProvider(p));
    return () => {
      alive = false;
    };
  }, [provider]);

  if (!profile) return null;

  const stats = [
    { label: t.profile.stats.swipes, value: swipes.length },
    { label: t.profile.stats.likes, value: swipes.filter((s) => s.action !== "pass").length },
    { label: t.profile.stats.matches, value: matches.length },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="grid grid-cols-1 lg:min-h-full lg:grid-cols-[440px_1fr]">
        {/* Your dossier, as others see it, and how to share it */}
        <div className="border-b border-line lg:border-r lg:border-b-0">
          <div className="lg:sticky lg:top-0">
            <div className="p-4 sm:p-5">
              <Mono className="mb-3">01 / {t.profile.preview}</Mono>
              <div className="h-[620px]">
                <ProfileCard profile={profile} onMore={() => setDetail(true)} preload />
              </div>
            </div>
            <SharePanel />
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-5 sm:px-5">
            <h1 className="display text-[3.4rem] text-paper lg:text-[4.6rem]">{t.profile.title}</h1>
            <Link href="/onboarding" className="press mb-2 inline-flex min-h-11 items-center font-mono text-[11px] tracking-[0.06em] text-mist uppercase underline-offset-4 hover:text-paper hover:underline">
              [ {t.profile.fullEditor} ]
            </Link>
          </header>

          <dl className="grid grid-cols-3 border-b border-line">
            {stats.map((s, i) => (
              <div key={s.label} className={i > 0 ? "border-l border-line px-4 py-4 sm:px-5" : "px-4 py-4 sm:px-5"}>
                <dd className="display text-[3.2rem] text-paper tabular-nums">{pad2(s.value)}</dd>
                <dt className="mono mt-2 text-[11px]">{s.label}</dt>
              </div>
            ))}
          </dl>

          <ProfileEditor startIndex={2} />

          <section aria-label={t.profile.data}>
            <Mono as="h2" className="border-b border-line px-4 py-3 text-[12px] sm:px-5">
              {t.profile.data}
            </Mono>
            <Row index="12" title={t.letterboxd.title} body={importNote ? t.letterboxd.appliedProfile : t.letterboxd.subtitle}>
              <Button size="sm" variant="accent" onClick={() => setImportOpen(true)}>
                {t.letterboxd.cta}
              </Button>
            </Row>
            <BackupRow />
            <Row index="14" title={t.nav.language}>
              <LanguageToggle />
            </Row>
            <Row index="15" title={t.profile.filmData} body={provider === "tmdb" ? t.profile.filmDataTmdb : provider === "imdb" ? t.profile.filmDataImdb : t.profile.filmDataOffline} />
            <Row index="16" title={t.profile.backend} body={backend === "supabase" ? t.profile.backendSupabase : t.profile.backendLocal}>
              <Link href="/auth" className={buttonClass("ghost", "sm")}>
                /auth →
              </Link>
            </Row>
            <Row index="17" title={t.profile.resetSwipes} body={t.profile.resetSwipesBody}>
              <Button
                size="sm"
                variant={confirm === "reset" ? "accent" : "ghost"}
                onClick={async () => {
                  if (confirm !== "reset") return setConfirm("reset");
                  await resetSwipes("all");
                  setConfirm(null);
                  setResetDone(true);
                }}
              >
                {resetDone ? t.profile.done : confirm === "reset" ? t.profile.confirm : t.common.reset}
              </Button>
            </Row>
            <Row index="18" title={t.profile.deleteAll} body={t.profile.deleteAllBody}>
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  if (confirm !== "delete") return setConfirm("delete");
                  await clearAll();
                  router.replace("/");
                }}
              >
                {confirm === "delete" ? t.profile.confirm : t.profile.deleteAll}
              </Button>
            </Row>
          </section>

          <Disclaimer className="mt-auto border-t border-line px-4 py-5 sm:px-5" withSources />
        </div>
      </div>

      <Sheet open={importOpen} onClose={() => setImportOpen(false)} wide title={t.letterboxd.title} subtitle={t.letterboxd.subtitle}>
        {importOpen && (
          <LetterboxdImportPanel
            onApply={async (imp) => {
              await saveProfile(applyImportToProfile(profile, imp));
              setImportOpen(false);
              setImportNote(true);
            }}
          />
        )}
      </Sheet>
      <Sheet open={detail} onClose={() => setDetail(false)} wide bleed label={profile.displayName}>
        <ProfileDetail profile={profile} compat={null} />
      </Sheet>
    </div>
  );
}

/** `[ DOWNLOAD 4:5 DOSSIER PNG ]`, the public dossier link and copy. */
function SharePanel() {
  const { t, locale } = useI18n();
  const { profile } = useStore();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!profile) return null;
  const path = `/u/${profile.username}`;

  const download = async () => {
    setBusy(true);
    try {
      const canvas = await renderDossierCard({
        profile,
        locale,
        hotTake: lt(profile.hotTake, locale) || undefined,
        labels: {
          dossier: t.profile.dossierLabels.dossier,
          fourFavorites: t.card.fourFavorites,
          auteurs: t.profile.dossierLabels.auteurs,
          hotTake: t.card.hotTake,
          tagline: t.landing.headline,
          meta: `${cityLabel(profile.city, locale)} · ${modeText(profile.mode, t)}`,
        },
      });
      await saveCanvas(canvas, `meetboxd-dossier-${profile.username}.png`);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="border-t border-line">
      <Mono className="px-4 pt-4 sm:px-5">{t.profile.share}</Mono>
      <div className="p-4 pt-3 sm:p-5 sm:pt-3">
        <button type="button" onClick={() => void download()} disabled={busy} className="cell-btn flex h-14 w-full items-center justify-center bg-cobalt px-3 text-white hover:bg-cobalt-hover disabled:opacity-60">
          <span className="font-mono text-[12px] tracking-[0.06em] uppercase">[ {busy ? t.profile.rendering : t.profile.downloadDossier} ]</span>
        </button>
        <div className="-mt-px grid grid-cols-[1fr_auto] border border-line">
          <Link href={path} className="cell-btn flex h-12 min-w-0 items-center px-3 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card">
            <span className="truncate">
              {t.profile.publicDossier} · {path} ↗
            </span>
          </Link>
          <button type="button" onClick={() => void copy()} className="cell-btn flex h-12 items-center border-l border-line px-3 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card">
            <span>[ {copied ? t.profile.copied : t.profile.copyLink} ]</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function BackupRow() {
  const { t } = useI18n();
  const store = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);

  const exportJson = () => {
    const now = new Date();
    const text = serializeBackup({ profile: store.profile, swipes: store.swipes, matches: store.matches, messages: store.messages, filters: store.filters }, now);
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFilename(store.profile, now);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      await store.restore(parseBackup(await file.text()));
      setNote(t.profile.restored);
    } catch (err) {
      setNote(err instanceof BackupError ? t.profile.backupErrors[err.code] : t.letterboxd.errors.generic);
    } finally {
      if (input.current) input.current.value = "";
    }
  };

  return (
    <Row index="13" title={t.profile.backup} body={note ?? t.profile.backupBody}>
      <div className="flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={exportJson}>
          {t.profile.exportJson}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => input.current?.click()}>
          {t.profile.importJson}
        </Button>
        <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void importJson(e.target.files?.[0])} />
      </div>
    </Row>
  );
}

function Row({ index, title, body, children }: { index: string; title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
      <div className="min-w-0">
        <div className="font-mono text-[12px] tracking-[0.06em] text-paper uppercase">
          <span className="text-mist">{index} / </span>
          {title}
        </div>
        {body && <div className="mt-1 text-[13.5px] leading-snug text-mist">{body}</div>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}
