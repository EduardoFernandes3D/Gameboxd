"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/games", label: "Games" },
  { href: "/diary", label: "Diary" },
  { href: "/lists", label: "Lists" },
  { href: "/library", label: "Library" },
];

export function Nav({ avatar }: { avatar: React.ReactNode }) {
  const path = usePathname();
  const active = (href: string) =>
    href === "/" ? path === "/" : path.startsWith(href) || (href === "/games" && path.startsWith("/game/"));
  return (
    <header className="relative z-20 flex items-center justify-between border-b border-line px-6 py-5 lg:px-20">
      <div className="flex items-center gap-12">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-[22px] w-[22px] items-center justify-center rounded-md bg-primary">
            <span className="h-2 w-2 rounded-full bg-bg" />
          </span>
          <span className="font-display text-[22px] font-black tracking-[-0.03em]">gameboxd</span>
        </Link>
        <nav className="hidden gap-7 text-sm font-semibold uppercase tracking-[0.06em] md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={active(l.href) ? "text-text" : "text-muted hover:text-text"}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <form action="/games" className="hidden items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-sm sm:flex">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8E96A3" strokeWidth="2.5">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input name="q" placeholder="Search games" className="w-48 bg-transparent text-text outline-none placeholder:text-muted" />
        </form>
        <Link href="/games?log=1" className="btn-primary !py-2">
          + Log
        </Link>
        {avatar}
      </div>
    </header>
  );
}

export function MobileTabs() {
  const path = usePathname();
  const tabs = [
    { href: "/", label: "Home" },
    { href: "/games", label: "Games" },
    { href: "/library", label: "Library" },
    { href: "/profile", label: "Profile" },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-bg/95 pb-6 pt-3 text-xs font-semibold md:hidden">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={(t.href === "/" ? path === "/" : path.startsWith(t.href)) ? "text-text" : "text-muted"}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
