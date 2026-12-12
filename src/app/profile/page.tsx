import Link from "next/link";
import { Suspense } from "react";
import { Cover } from "@/components/Cover";
import { Empty, Loading, SectionHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { recentLogs, yearStats } from "@/lib/queries";
import { getCurrentUser } from "@/lib/user";

export default function ProfilePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  const [favs, recent, stats, played, listCount, backlog, ratings, platforms] = await Promise.all([
    db.userGame.findMany({ where: { userId: user.id, favouriteRank: { not: null } }, orderBy: { favouriteRank: "asc" }, include: { game: true } }),
    recentLogs(user.id, 6),
    yearStats(user.id),
    db.userGame.count({ where: { userId: user.id, played: true } }),
    db.list.count({ where: { userId: user.id } }),
    db.userGame.count({ where: { userId: user.id, backlog: true } }),
    db.userGame.groupBy({ by: ["rating"], where: { userId: user.id, rating: { not: null } }, _count: true }),
    db.log.groupBy({ by: ["platform"], where: { userId: user.id, platform: { not: null } }, _count: true }),
  ]);
  const histogram = Array.from({ length: 10 }, (_, i) => ratings.find((r) => r.rating === i + 1)?._count ?? 0);
  const maxBar = Math.max(1, ...histogram);
  const totalRated = histogram.reduce((a, b) => a + b, 0);
  const avg = totalRated ? histogram.reduce((sum, n, i) => sum + n * (i + 1), 0) / totalRated / 2 : 0;
  const topPlatforms = platforms.sort((a, b) => b._count - a._count).slice(0, 5);

  return (
    <div className="flex flex-col">
      <section className="flex flex-wrap items-center justify-between gap-8 px-6 pb-7 pt-12 lg:px-20">
        <div className="flex items-center gap-6">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-backlog to-like font-display text-[34px] font-black text-bg">
            {user.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-[40px] font-black leading-[42px] tracking-[-0.03em] text-white">{user.name}</h1>
            {user.bio && <p className="text-sm text-muted">{user.bio}</p>}
            {user.steamId ? (
              <span className="flex items-center gap-1.5 text-[13px] text-muted">
                <span className="h-[7px] w-[7px] rounded-full bg-steam" /> Steam linked · {stats.steamOwned} games owned
              </span>
            ) : (
              <Link href="/settings" className="text-[13px] text-primary">Edit profile and connect Steam</Link>
            )}
          </div>
        </div>
        <div className="flex">
          <ProfileStat value={played} label="GAMES" />
          <ProfileStat value={stats.gamesThisYear} label="THIS YEAR" />
          <ProfileStat value={listCount} label="LISTS" href="/lists" />
          <ProfileStat value={backlog} label="BACKLOG" href="/library?filter=backlog" accent last />
        </div>
      </section>
      <div className="flex gap-7 border-b border-line px-6 text-sm font-semibold lg:px-20">
        <span className="border-b-2 border-primary py-3.5">Profile</span>
        <Link href="/diary" className="py-3.5 text-muted hover:text-text">Diary</Link>
        <Link href="/lists" className="py-3.5 text-muted hover:text-text">Lists</Link>
        <Link href="/library?filter=backlog" className="py-3.5 text-muted hover:text-text">Backlog</Link>
        <Link href="/settings" className="py-3.5 text-muted hover:text-text">Settings</Link>
      </div>

      <section className="flex flex-col gap-16 px-6 pb-20 pt-10 lg:flex-row lg:px-20">
        <div className="flex flex-1 flex-col gap-10">
          <div className="flex flex-col gap-4">
            <SectionHeader title="Favourite games" />
            {favs.length ? (
              <div className="grid grid-cols-4 gap-4">
                {favs.map((f) => (
                  <Link key={f.gameId} href={`/game/${f.game.key}`}>
                    <Cover title={f.game.title} src={f.game.coverUrl} titleSize="text-xl" />
                  </Link>
                ))}
              </div>
            ) : (
              <Empty>Pick up to four favourites from any game page (“Add to favourites”).</Empty>
            )}
          </div>
          <div className="flex flex-col gap-4">
            <SectionHeader title="Recent activity" href="/diary" linkLabel="All" />
            {recent.length ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {recent.map((l) => (
                  <Link key={l.id} href={`/game/${l.game.key}`}>
                    <Cover title={l.game.title} src={l.game.coverUrl} titleSize="text-sm" />
                  </Link>
                ))}
              </div>
            ) : (
              <Empty>Nothing logged yet.</Empty>
            )}
          </div>
        </div>
        <aside className="flex w-full flex-col gap-9 lg:w-[300px] lg:shrink-0">
          <div className="flex flex-col gap-3.5">
            <div className="flex justify-between border-b border-line pb-2.5">
              <span className="label">Ratings</span>
              {totalRated > 0 && <span className="text-[13px] text-muted">avg {avg.toFixed(1)}</span>}
            </div>
            <div className="flex items-end gap-3">
              <span className="text-xs text-primary">★</span>
              <div className="flex h-[72px] flex-1 items-end gap-[3px]">
                {histogram.map((n, i) => (
                  <div
                    key={i}
                    title={`${(i + 1) / 2} stars: ${n}`}
                    className={`flex-1 rounded-t-sm ${n === maxBar && n > 0 ? "bg-primary" : "bg-[#3A414D]"}`}
                    style={{ height: `${Math.max(4, (n / maxBar) * 72)}px` }}
                  />
                ))}
              </div>
              <span className="text-xs text-primary">★★★★★</span>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <span className="label border-b border-line pb-2.5">Played on</span>
            {topPlatforms.length === 0 && <span className="text-sm text-muted">Log games with a platform to see this.</span>}
            {topPlatforms.map((p) => (
              <div key={p.platform} className="flex justify-between text-sm">
                <span>{p.platform}</span>
                <span className="text-muted">{p._count}</span>
              </div>
            ))}
          </div>
        </aside>
      </section>
    </div>
  );
}

function ProfileStat({ value, label, href, accent, last }: { value: number; label: string; href?: string; accent?: boolean; last?: boolean }) {
  const body = (
    <div className={`flex flex-col items-center px-6 ${last ? "pr-0" : "border-r border-line"}`}>
      <span className={`font-display text-[28px] font-extrabold ${accent ? "text-backlog" : "text-text"}`}>{value}</span>
      <span className="text-xs font-semibold tracking-[0.1em] text-muted">{label}</span>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
