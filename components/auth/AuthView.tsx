"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/services";
import type { AccountState } from "@/lib/services/supabase-client";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Disclaimer } from "../layout/Footer";
import { LanguageToggle } from "../layout/LanguageToggle";
import { buttonClass, Logo, Mono } from "../ui/primitives";

/** The Supabase helpers are loaded only when Supabase is configured, so local mode never ships the client. */
const supabase = () => import("@/lib/services/supabase-client");

/**
 * /auth: in local mode, a plain explanation of where your data lives and how
 * to switch accounts on. With Supabase: Email magic link / 6-digit code,
 * one-tap guest session, linking an email to a guest, sign out.
 */
export function AuthView() {
  const { t } = useI18n();
  const configured = isSupabaseConfigured();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="grid h-16 grid-cols-[auto_1fr_auto] items-center border-b border-line px-4 sm:h-[72px] sm:px-5">
        <Link href="/" className="press hit">
          <Logo className="text-[1.9rem] sm:text-[2.3rem]" />
        </Link>
        <p className="mono justify-self-center">{t.auth.eyebrow}</p>
        <LanguageToggle />
      </header>
      <section className="border-b border-line px-4 py-6 sm:px-5 lg:py-8">
        <Mono className="text-[11px]">{t.auth.eyebrow} / 01</Mono>
        <h1 className="display mt-2 text-[4rem] text-paper sm:text-[6.5rem]">{t.auth.title}</h1>
      </section>
      <div className="flex-1">{configured ? <SupabaseAuth /> : <LocalMode />}</div>
      <Disclaimer className="border-t border-line px-4 py-6 sm:px-5" withSources />
    </div>
  );
}

function LocalMode() {
  const { t } = useI18n();
  const { profile } = useStore();
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2">
      <Panel index="02" title={t.auth.localTitle} className="lg:border-r lg:border-line">
        <p className="max-w-xl text-[15px] leading-relaxed text-paper/90">{t.auth.localBody}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={profile ? "/discover" : "/onboarding"} className={buttonClass("accent", "lg")}>
            {profile ? t.landing.continue : t.auth.build} <span aria-hidden>→</span>
          </Link>
          {profile && (
            <Link href="/profile" className={buttonClass("ghost", "lg")}>
              {t.auth.toProfile}
            </Link>
          )}
        </div>
      </Panel>
      <Panel index="03" title="Supabase">
        <p className="max-w-xl text-[14px] leading-relaxed text-mist">{t.auth.localHow}</p>
        <pre className="mt-4 overflow-x-auto border border-line bg-card px-4 py-3 font-mono text-[12px] leading-relaxed text-paper">
          {`NEXT_PUBLIC_DATA_BACKEND=supabase
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>`}
        </pre>
      </Panel>
    </div>
  );
}

type Busy = null | "send" | "verify" | "guest" | "link" | "out";

function SupabaseAuth() {
  const { t } = useI18n();
  const [account, setAccount] = useState<AccountState | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);

  useEffect(() => {
    let alive = true;
    supabase()
      .then((m) => m.getAccount())
      .then((a) => alive && setAccount(a))
      .catch(() => alive && setAccount({ kind: "none" }));
    return () => {
      alive = false;
    };
  }, []);

  const redirect = () => `${window.location.origin}/auth`;
  const run = async (what: Busy, fn: () => Promise<void>) => {
    setBusy(what);
    setError(false);
    try {
      await fn();
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };
  // After signing in or out, "me" is a different person: reload so the store re-reads everything.
  const reloadTo = (path: string) => window.location.assign(path);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const status = !account
    ? "…"
    : account.kind === "email"
      ? t.auth.statusEmail(account.email ?? "")
      : account.kind === "guest"
        ? account.pendingEmail
          ? `${t.auth.statusGuest} · ${t.auth.pending(account.pendingEmail)}`
          : t.auth.statusGuest
        : t.auth.statusNone;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
        <p className="font-mono text-[12px] tracking-[0.06em] text-paper uppercase">
          <span className="text-mist">
            02 / {t.auth.status} {"// "}
          </span>
          {status}
        </p>
        {account && account.kind !== "none" && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              run("out", async () => {
                await (await supabase()).signOut();
                reloadTo("/");
              })
            }
            className="press h-10 border border-line-strong px-3 font-mono text-[11px] tracking-[0.06em] text-paper uppercase hover:bg-card"
          >
            [ {t.auth.signOut} ]
          </button>
        )}
      </div>

      {(error || note) && (
        <p role={error ? "alert" : "status"} className="border-b border-line border-l-2 border-l-cobalt px-4 py-3 font-mono text-[12px] text-paper sm:px-5">
          {error ? t.auth.error : note}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2">
        {account?.kind !== "email" && (
          <Panel index="03" title={account?.kind === "guest" ? t.auth.linkTitle : t.auth.emailTitle} className="lg:border-r lg:border-line">
            <p className="max-w-xl text-[14px] leading-relaxed text-mist">{account?.kind === "guest" ? t.auth.linkBody : t.auth.emailBody}</p>
            <form
              className="mt-4 grid grid-cols-[1fr_auto] border border-line"
              onSubmit={(e) => {
                e.preventDefault();
                if (!validEmail) return;
                const addr = email.trim();
                if (account?.kind === "guest")
                  void run("link", async () => {
                    await (await supabase()).linkEmail(addr, redirect());
                    setNote(t.auth.linked(addr));
                  });
                else
                  void run("send", async () => {
                    await (await supabase()).sendMagicLink(addr, redirect());
                    setSentTo(addr);
                    setNote(t.auth.sent(addr));
                  });
              }}
            >
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.auth.emailPh} aria-label={t.auth.emailPh} autoComplete="email" className="h-12 min-w-0 bg-ink px-3 text-paper outline-none placeholder:text-dim focus:bg-card" />
              <button type="submit" disabled={!validEmail || busy !== null} className="cell-btn flex h-12 items-center border-l border-line bg-cobalt px-4 text-white hover:bg-cobalt-hover disabled:opacity-50">
                <span className="font-mono text-[11px] tracking-[0.06em] uppercase">[ {account?.kind === "guest" ? t.auth.link : t.auth.send} ]</span>
              </button>
            </form>
            {sentTo && (
              <form
                className="mt-3 grid grid-cols-[1fr_auto] border border-line"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run("verify", async () => {
                    await (await supabase()).verifyEmailCode(sentTo, code.trim());
                    reloadTo("/discover");
                  });
                }}
              >
                <input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder={t.auth.codePh} aria-label={t.auth.codePh} autoComplete="one-time-code" className="h-12 min-w-0 bg-ink px-3 font-mono tracking-[0.3em] text-paper tabular-nums outline-none placeholder:tracking-normal placeholder:text-dim focus:bg-card" />
                <button type="submit" disabled={code.length < 6 || busy !== null} className="cell-btn flex h-12 items-center border-l border-line px-4 text-paper hover:bg-card disabled:opacity-50">
                  <span className="font-mono text-[11px] tracking-[0.06em] uppercase">[ {t.auth.verify} ]</span>
                </button>
              </form>
            )}
          </Panel>
        )}
        {account?.kind === "none" && (
          <Panel index="04" title={t.auth.guestTitle}>
            <p className="max-w-xl text-[14px] leading-relaxed text-mist">{t.auth.guestBody}</p>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                run("guest", async () => {
                  await (await supabase()).continueAsGuest();
                  reloadTo("/onboarding");
                })
              }
              className={cn(buttonClass("primary", "lg"), "mt-4")}
            >
              {t.auth.guest} <span aria-hidden>→</span>
            </button>
          </Panel>
        )}
      </div>
    </div>
  );
}

function Panel({ index, title, children, className }: { index: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border-b border-line px-4 py-6 sm:px-5", className)}>
      <Mono as="h2" className="text-[12px]">
        {index} / {title}
      </Mono>
      <div className="mt-3">{children}</div>
    </section>
  );
}
