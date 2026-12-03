"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { applyImportToProfile } from "@/lib/letterboxd/apply";
import { fetchProvider, knownProvider } from "@/lib/tmdb";
import { ProfileCard } from "../discover/ProfileCard";
import { ProfileDetail } from "../discover/ProfileDetail";
import { LetterboxdImportPanel } from "../letterboxd/LetterboxdImport";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { Sheet } from "../ui/Sheet";
import { Button, buttonClass, Mono } from "../ui/primitives";

const pad2 = (n: number) => String(n).padStart(2, "0");

export function ProfileView() {
  const { t } = useI18n();
  const router = useRouter();
  const { profile, swipes, matches, resetSwipes, clearAll, backend, saveProfile } = useStore();
  const [importOpen, setImportOpen] = useState(false);
  const [importNote, setImportNote] = useState(false);
  const [detail, setDetail] = useState(false);
  const [confirm, setConfirm] = useState<"reset" | "delete" | null>(null);
  const [resetDone, setResetDone] = useState(false);
  const [provider, setProvider] = useState(knownProvider);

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
      <div className="grid lg:min-h-full lg:grid-cols-[440px_1fr]">
        {/* Your dossier */}
        <div className="border-b border-line p-4 sm:p-5 lg:border-r lg:border-b-0">
          <Mono className="mb-3">01 / {t.profile.preview}</Mono>
          <div className="h-[660px]">
            <ProfileCard profile={profile} onMore={() => setDetail(true)} preload />
          </div>
        </div>

        <div className="flex flex-col">
          <header className="border-b border-line px-4 py-5 sm:px-5">
            <h1 className="display text-[3.4rem] text-paper lg:text-[4.6rem]">{t.profile.title}</h1>
          </header>

          <dl className="grid grid-cols-3 border-b border-line">
            {stats.map((s, i) => (
              <div key={s.label} className={i > 0 ? "border-l border-line px-4 py-4 sm:px-5" : "px-4 py-4 sm:px-5"}>
                <dd className="display text-[3.6rem] text-paper tabular-nums">{pad2(s.value)}</dd>
                <dt className="mono mt-2 text-[11px]">{s.label}</dt>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-3 border-b border-line px-4 py-4 sm:px-5">
            <Link href="/onboarding" className={buttonClass("primary", "lg")}>
              {t.profile.edit}
            </Link>
            {profile.letterboxd && (
              <a href={`https://letterboxd.com/${encodeURIComponent(profile.letterboxd)}/`} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "lg")}>
                letterboxd.com/{profile.letterboxd} ↗
              </a>
            )}
          </div>

          <section className="flex flex-col">
            <Row index="02" title={t.letterboxd.title} body={importNote ? t.letterboxd.appliedProfile : t.letterboxd.subtitle}>
              <Button size="sm" variant="accent" onClick={() => setImportOpen(true)}>
                {t.letterboxd.cta}
              </Button>
            </Row>
            <Row index="02" title={t.nav.language}>
              <LanguageToggle />
            </Row>
            <Row index="03" title={t.profile.filmData} body={provider === "tmdb" ? t.profile.filmDataTmdb : provider === "imdb" ? t.profile.filmDataImdb : t.profile.filmDataOffline} />
            <Row index="04" title={t.profile.backend} body={backend === "supabase" ? t.profile.backendSupabase : t.profile.backendLocal} />
            <Row index="05" title={t.profile.resetSwipes} body={t.profile.resetSwipesBody}>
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
            <Row index="06" title={t.profile.deleteAll} body={t.profile.deleteAllBody}>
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

function Row({ index, title, body, children }: { index: string; title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-4 sm:px-5">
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
