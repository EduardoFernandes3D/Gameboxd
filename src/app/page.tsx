import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Cover } from "@/components/Cover";
import { Empty, Loading, SectionHeader, Stars } from "@/components/ui";
import { getCurrentUser } from "@/lib/user";
import { neverPlayed, recentLogs, yearStats } from "@/lib/queries";
import { db } from "@/lib/db";
import { statusLabel } from "@/lib/format";

export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  await connection();
  const user = await getCurrentUser();
  const [logs, stats, unplayed, latestReview] = await Promise.all([
    recentLogs(user.id, 6),
    yearStats(user.id),
    neverPlayed(user.id),
    db.log.findFirst({
      where: { userId: user.id, review: { not: null } },
      orderBy: { playedOn: "desc" },
      include: { game: true },
    }),
  ]);
  const weekday = new Date().toLocaleDateString("en-US", { weekday: "long" });

  return (
    <div className="flex flex-col">
      <section className="flex flex-wrap items-end justify-between gap-8 px-6 pb-10 pt-14 lg:px-20">
        <div className="flex flex-col gap-2.5">
          <span className="label">{weekday}</span>
          <h1 className="font-display text-4xl font-black leading-[1.04] tracking-[-0.03em] lg:text-[56px]">
            Welcome back, {user.name}.
            <br />
            <span className="text-muted">What did you play?</span>
          </h1>
        </div>
        <div className="flex gap-10">
          <Stat value={stats.gamesThisYear} label="games this year" accent />
          <Stat value={`${Math.round(stats.steamMinutes / 60)}h`} label="played on Steam" />
          <Stat value={stats.reviews} label="reviews" />
        </div>
      </section>

      <section className="flex flex-col gap-4 px-6 pb-12 lg:px-20">
        <SectionHeader title="Recently logged" href="/diary" linkLabel="Diary" />
        {logs.length === 0 ? (
          <Empty>
            Nothing logged yet. <Link href="/games" className="text-primary">Find a game</Link> and press “Review or log”.
          </Empty>
        ) : (
          <div className="grid grid-cols-3 gap-5 sm:grid-cols-4 lg:grid-cols-6">
            {logs.map((log) => (
              <Link key={log.id} href={`/game/${log.game.key}`} className="flex flex-col gap-2">
                <Cover title={log.game.title} src={log.game.coverUrl} titleSize="text-xl" />
                <div className="flex items-center justify-between text-[15px]">
                  <Stars rating={log.rating} />
                  {log.liked ? (
                    <span className="text-sm text-like">♥</span>
                  ) : (
                    <span className="text-xs font-semibold uppercase text-muted">
                      {log.replay ? "Replay" : statusLabel(log.status)}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-16 px-6 pb-20 lg:flex-row lg:px-20">
        <div className="flex flex-col gap-4 lg:w-[560px] lg:shrink-0">
          <SectionHeader
            title="Owned on Steam · never played"
            href="/library?filter=never"
            linkLabel={`${unplayed.length} games`}
            accent
          />
          {user.steamId ? (
            unplayed.length ? (
              <>
                <div className="grid grid-cols-5 gap-3">
                  {unplayed.slice(0, 5).map((o) => (
                    <Link key={o.gameId} href={`/game/${o.game.key}`}>
                      <Cover title={o.game.title} src={o.game.coverUrl} titleSize="text-[13px]" />
                    </Link>
                  ))}
                </div>
                <p className="text-sm leading-[21px] text-muted">
                  Pulled from your Steam library. Open one to add it to your backlog or log it as played.
                </p>
              </>
            ) : (
              <Empty>You&apos;ve played everything you own. Impressive.</Empty>
            )
          ) : (
            <Empty>
              <Link href="/settings" className="text-primary">Connect Steam</Link> to see the games you own.
            </Empty>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-4">
          <SectionHeader title="Your latest review" href="/diary" linkLabel="All reviews" />
          {latestReview ? (
            <Link href={`/game/${latestReview.game.key}`} className="flex gap-4">
              <Cover title={latestReview.game.title} src={latestReview.game.coverUrl} className="w-[70px] shrink-0" titleSize="text-[0px]" />
              <div className="flex flex-col gap-1.5">
                <span className="text-lg font-bold">
                  {latestReview.game.title} <span className="font-normal text-muted">{latestReview.game.year}</span>
                </span>
                <span className="text-[13px] text-muted">
                  <Stars rating={latestReview.rating} /> {statusLabel(latestReview.status)}
                  {latestReview.hours ? ` · ${latestReview.hours}h` : ""}
                  {latestReview.platform ? ` on ${latestReview.platform}` : ""}
                </span>
                <p className="line-clamp-3 text-[15px] leading-[23px] text-soft">{latestReview.review}</p>
              </div>
            </Link>
          ) : (
            <Empty>Your reviews will show up here.</Empty>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ value, label, accent }: { value: React.ReactNode; label: string; accent?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className={`font-display text-[32px] font-extrabold ${accent ? "text-primary" : "text-text"}`}>{value}</span>
      <span className="text-[13px] text-muted">{label}</span>
    </div>
  );
}
