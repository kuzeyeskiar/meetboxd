"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { fetchProvider, knownProvider } from "@/lib/tmdb";
import { ProfileCard } from "../discover/ProfileCard";
import { ProfileDetail } from "../discover/ProfileDetail";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { IconExternal, IconRefresh, IconTrash } from "../ui/Icons";
import { Sheet } from "../ui/Sheet";
import { Button, buttonClass } from "../ui/primitives";

export function ProfileView() {
  const { t } = useI18n();
  const router = useRouter();
  const { profile, swipes, matches, resetSwipes, clearAll, backend } = useStore();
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
      <header className="flex h-14 items-center justify-between px-5 lg:h-20 lg:px-10">
        <h1 className="font-serif text-[1.75rem] leading-none lg:text-[2.25rem]">{t.profile.title}</h1>
        <LanguageToggle className="lg:hidden" />
      </header>

      <div className="mx-auto grid max-w-5xl gap-12 px-5 pb-14 lg:grid-cols-[400px_1fr] lg:gap-16 lg:px-10">
        <div>
          <p className="mb-3 text-[13px] text-mist">{t.profile.preview}</p>
          <div className="h-[640px]">
            <ProfileCard profile={profile} onMore={() => setDetail(true)} preload />
          </div>
        </div>

        <div className="flex flex-col gap-10 lg:pt-8">
          <dl className="grid grid-cols-3">
            {stats.map((s, i) => (
              <div key={s.label} className={i > 0 ? "border-l border-line pl-5" : ""}>
                <dd className="font-serif text-[2.8rem] leading-none tabular-nums">{s.value}</dd>
                <dt className="mt-2 text-[13px] leading-tight text-mist">{s.label}</dt>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-3">
            <Link href="/onboarding" className={buttonClass("primary")}>
              {t.profile.edit}
            </Link>
            {profile.letterboxd && (
              <a href={`https://letterboxd.com/${encodeURIComponent(profile.letterboxd)}/`} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost")}>
                letterboxd.com/{profile.letterboxd} <IconExternal size={15} />
              </a>
            )}
          </div>

          <section className="flex flex-col">
            <Row title={t.nav.language}>
              <LanguageToggle />
            </Row>
            <Row title={t.profile.filmData} body={provider === "tmdb" ? t.profile.filmDataTmdb : provider === "imdb" ? t.profile.filmDataImdb : t.profile.filmDataOffline} />
            <Row title={t.profile.backend} body={backend === "supabase" ? t.profile.backendSupabase : t.profile.backendLocal} />
            <Row title={t.profile.resetSwipes} body={t.profile.resetSwipesBody}>
              <Button
                size="sm"
                variant={confirm === "reset" ? "accent" : "subtle"}
                onClick={async () => {
                  if (confirm !== "reset") return setConfirm("reset");
                  await resetSwipes("all");
                  setConfirm(null);
                  setResetDone(true);
                }}
              >
                <IconRefresh size={15} /> {resetDone ? t.profile.done : confirm === "reset" ? t.profile.confirm : t.common.reset}
              </Button>
            </Row>
            <Row title={t.profile.deleteAll} body={t.profile.deleteAllBody}>
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  if (confirm !== "delete") return setConfirm("delete");
                  await clearAll();
                  router.replace("/");
                }}
              >
                <IconTrash size={15} /> {confirm === "delete" ? t.profile.confirm : t.profile.deleteAll}
              </Button>
            </Row>
          </section>

          <Disclaimer withSources />
        </div>
      </div>

      <Sheet open={detail} onClose={() => setDetail(false)} wide bleed label={profile.displayName}>
        <ProfileDetail profile={profile} compat={null} />
      </Sheet>
    </div>
  );
}

function Row({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="hairline-t flex items-center justify-between gap-4 py-4 first:border-t-0">
      <div className="min-w-0">
        <div className="text-[14.5px] text-paper">{title}</div>
        {body && <div className="mt-0.5 text-[13px] leading-snug text-mist">{body}</div>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}
