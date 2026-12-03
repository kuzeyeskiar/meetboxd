"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { IconChat, IconDiscover, IconUser } from "../ui/Icons";
import { Headshot } from "../ui/Portrait";
import { Logo } from "../ui/primitives";
import { Disclaimer } from "./Footer";
import { LanguageToggle } from "./LanguageToggle";

function useNav() {
  const { t } = useI18n();
  const { totalUnread } = useStore();
  const pathname = usePathname();
  return [
    { href: "/discover", label: t.nav.discover, Icon: IconDiscover, badge: 0 },
    { href: "/matches", label: t.nav.matches, Icon: IconChat, badge: totalUnread },
    { href: "/profile", label: t.nav.profile, Icon: IconUser, badge: 0 },
  ].map((n) => ({ ...n, active: pathname === n.href || pathname.startsWith(`${n.href}/`) }));
}

export function SideRail() {
  const nav = useNav();
  const { t } = useI18n();
  const { profile } = useStore();
  return (
    <aside className="relative hidden w-64 shrink-0 flex-col border-r border-line bg-ink-2/60 px-5 py-7 lg:flex">
      <Link href="/" className="press self-start rounded-lg px-2">
        <Logo />
      </Link>
      <nav className="mt-10 flex flex-col gap-0.5" aria-label={t.nav.main}>
        {nav.map(({ href, label, Icon, badge, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "press relative flex h-11 items-center gap-3 rounded-xl px-3 text-[14px]",
              active ? "bg-white/[0.05] text-paper" : "text-mist hover:bg-white/[0.03] hover:text-paper",
            )}
          >
            {active && <span className="absolute top-3 bottom-3 left-0 w-[2px] rounded-full bg-amber" aria-hidden />}
            <Icon size={20} weight={active ? "fill" : "regular"} className={active ? "text-paper" : ""} />
            <span className="flex-1">{label}</span>
            {badge > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1.5 text-[11px] font-semibold text-ink tabular-nums">{badge}</span>}
          </Link>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-5">
        {profile && (
          <Link href="/profile" className="press flex items-center gap-3 rounded-xl p-2 hover:bg-white/[0.03]">
            <Headshot person={profile} size={40} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] text-paper">{profile.displayName}</span>
              <span className="block truncate text-[12px] text-mist">@{profile.username}</span>
            </span>
          </Link>
        )}
        <LanguageToggle className="self-start" />
        <Disclaimer />
      </div>
    </aside>
  );
}

export function TabBar() {
  const nav = useNav();
  const { t } = useI18n();
  return (
    <nav
      className="relative z-30 flex shrink-0 border-t border-white/[0.06] bg-ink-2/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label={t.nav.main}
    >
      {nav.map(({ href, label, Icon, badge, active }) => (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn("press relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px]", active ? "text-paper" : "text-dim")}
        >
          <span className="relative">
            <Icon size={23} weight={active ? "fill" : "regular"} className={active ? "text-amber" : ""} />
            {badge > 0 && (
              <span className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-amber px-1 text-[10px] font-semibold text-ink tabular-nums">{badge}</span>
            )}
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
