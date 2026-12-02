"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar, Logo } from "../ui/primitives";
import { IconChat, IconDiscover, IconUser } from "../ui/Icons";
import { Disclaimer } from "./Footer";
import { LanguageToggle } from "./LanguageToggle";
import { Splash } from "./Splash";

const APP_ROUTES = ["/discover", "/matches", "/profile"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, profile } = useStore();
  const isApp = APP_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));

  useEffect(() => {
    if (ready && isApp && !profile) router.replace("/onboarding");
  }, [ready, isApp, profile, router]);

  if (!ready) return <Splash />;
  if (!isApp) return <>{children}</>;
  if (!profile) return <Splash />;

  return (
    <div className="relative flex h-dvh flex-col lg:flex-row">
      <SideRail />
      <main className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</main>
      <TabBar />
    </div>
  );
}

function useNav() {
  const { t } = useI18n();
  const { totalUnread } = useStore();
  return [
    { href: "/discover", label: t.nav.discover, Icon: IconDiscover, badge: 0 },
    { href: "/matches", label: t.nav.matches, Icon: IconChat, badge: totalUnread },
    { href: "/profile", label: t.nav.profile, Icon: IconUser, badge: 0 },
  ];
}

function SideRail() {
  const pathname = usePathname();
  const nav = useNav();
  const { profile } = useStore();
  return (
    <aside className="relative z-20 hidden w-64 shrink-0 flex-col border-r border-line bg-ink-2/60 px-5 py-7 backdrop-blur lg:flex">
      <Link href="/" className="px-2">
        <Logo />
      </Link>
      <nav className="mt-10 flex flex-col gap-1">
        {nav.map(({ href, label, Icon, badge }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "group flex h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition-colors",
                active ? "bg-white/[0.06] text-paper" : "text-mist hover:bg-white/[0.03] hover:text-paper",
              )}
            >
              <Icon size={19} className={active ? "text-orange" : ""} />
              <span className="flex-1">{label}</span>
              {badge > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-orange px-1.5 text-[11px] font-bold tabular-nums text-ink">{badge}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-5">
        {profile && (
          <Link href="/profile" className="flex items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-line-strong">
            <Avatar profile={profile} size={36} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-paper">{profile.displayName}</span>
              <span className="block truncate text-xs text-mist">@{profile.username}</span>
            </span>
          </Link>
        )}
        <LanguageToggle className="self-start" />
        <Disclaimer />
      </div>
    </aside>
  );
}

function TabBar() {
  const pathname = usePathname();
  const nav = useNav();
  return (
    <nav className="relative z-30 flex shrink-0 border-t border-line bg-ink-2/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      {nav.map(({ href, label, Icon, badge }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors", active ? "text-paper" : "text-dim")}
          >
            <span className="relative">
              <Icon size={22} className={active ? "text-orange" : ""} />
              {badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-orange px-1 text-[10px] font-bold tabular-nums text-ink">{badge}</span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
