"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { isTmdbEnabled } from "@/lib/tmdb";
import { ProfileCard } from "../discover/ProfileCard";
import { ProfileDetail } from "../discover/ProfileDetail";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { IconExternal, IconRefresh, IconTrash } from "../ui/Icons";
import { Sheet } from "../ui/Sheet";
import { Button, Label } from "../ui/primitives";

export function ProfileView() {
  const { t } = useI18n();
  const router = useRouter();
  const { profile, swipes, matches, resetSwipes, clearAll, backend } = useStore();
  const [detail, setDetail] = useState(false);
  const [confirm, setConfirm] = useState<"reset" | "delete" | null>(null);
  const [resetDone, setResetDone] = useState(false);
  if (!profile) return null;

  const stats = [
    { label: t.profile.stats.swipes, value: swipes.length },
    { label: t.profile.stats.likes, value: swipes.filter((s) => s.action !== "pass").length },
    { label: t.profile.stats.matches, value: matches.length },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <header className="flex h-14 items-center justify-between px-5 lg:h-20 lg:px-10">
        <h1 className="font-serif text-[1.7rem] leading-none lg:text-[2.2rem]">{t.profile.title}</h1>
        <LanguageToggle className="lg:hidden" />
      </header>

      <div className="mx-auto grid max-w-5xl gap-10 px-5 pb-12 lg:grid-cols-[420px_1fr] lg:px-10">
        <div>
          <Label className="mb-3">{t.profile.preview}</Label>
          <div className="h-[680px]">
            <ProfileCard profile={profile} onMore={() => setDetail(true)} />
          </div>
        </div>

        <div className="flex flex-col gap-8 lg:pt-7">
          <div className="grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-line p-4">
                <div className="text-[2rem] font-semibold tabular-nums">{s.value}</div>
                <div className="mt-1 text-[12px] leading-tight text-mist">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/onboarding">
              <Button>{t.profile.edit}</Button>
            </Link>
            {profile.letterboxd && (
              <a href={`https://letterboxd.com/${encodeURIComponent(profile.letterboxd)}/`} target="_blank" rel="noopener noreferrer">
                <Button variant="ghost">
                  @{profile.letterboxd} <IconExternal size={15} />
                </Button>
              </a>
            )}
          </div>

          <section className="flex flex-col divide-y divide-line rounded-2xl border border-line">
            <Row title={t.nav.language}>
              <LanguageToggle />
            </Row>
            <Row title={t.profile.tmdb} body={isTmdbEnabled() ? t.profile.tmdbOn : t.profile.tmdbOff} />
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
                <IconRefresh size={15} /> {resetDone ? "✓" : confirm === "reset" ? t.profile.confirm : t.common.reset}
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

          <Disclaimer withTmdb />
        </div>
      </div>

      <Sheet open={detail} onClose={() => setDetail(false)} wide>
        <ProfileDetail profile={profile} compat={null} />
      </Sheet>
    </div>
  );
}

function Row({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <div className="text-[14px] font-medium">{title}</div>
        {body && <div className="mt-0.5 text-[12.5px] leading-snug text-mist">{body}</div>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}
