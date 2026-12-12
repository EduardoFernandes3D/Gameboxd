import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Backdrop } from "@/components/Backdrop";
import { Cover } from "@/components/Cover";
import { GameActions } from "@/components/GameActions";
import { DeleteLogButton } from "@/components/DeleteLogButton";
import { Loading, SectionHeader, Stars } from "@/components/ui";
import { db } from "@/lib/db";
import { ensureDetails, getOrCreateGame } from "@/lib/games";
import { hoursText, splitList, statusLabel, timeAgo } from "@/lib/format";
import { refreshAchievements } from "@/lib/steam-sync";
import { steamConfigured } from "@/lib/steam";
import { getCurrentUser } from "@/lib/user";

export default function GamePage({ params }: PageProps<"/game/[key]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Game params={params} />
    </Suspense>
  );
}

async function Game({ params }: { params: PageProps<"/game/[key]">["params"] }) {
  const { key } = await params;
  const user = await getCurrentUser();
  const created = await getOrCreateGame(decodeURIComponent(key));
  if (!created) notFound();
  const game = (await ensureDetails(created.id)) ?? created;

  let ownership = await db.steamOwnership.findUnique({ where: { userId_gameId: { userId: user.id, gameId: game.id } } });
  if (ownership && user.steamId && game.steamAppId && steamConfigured()) {
    ownership = (await refreshAchievements(user.id, user.steamId, game.id, game.steamAppId).catch(() => null)) ?? ownership;
  }

  const [userGame, logs, lists] = await Promise.all([
    db.userGame.findUnique({ where: { userId_gameId: { userId: user.id, gameId: game.id } } }),
    db.log.findMany({ where: { userId: user.id, gameId: game.id }, orderBy: { playedOn: "desc" } }),
    db.list.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      include: { items: { where: { gameId: game.id }, select: { gameId: true } } },
    }),
  ]);

  const tags = [...splitList(game.genres), ...splitList(game.platforms)].slice(0, 6);
  const steamHours = ownership ? Math.round((ownership.playtimeMinutes / 60) * 10) / 10 : null;

  return (
    <div className="relative -mt-[75px] flex flex-col">
      <Backdrop src={game.backdropUrl} />

      <section className="relative flex flex-col gap-12 px-6 pb-14 pt-[275px] lg:flex-row lg:items-start lg:px-20">
        <div className="flex w-[240px] shrink-0 flex-col gap-3.5">
          <Cover title={game.title} src={game.coverUrl} titleSize="text-3xl" className="!rounded-md shadow-[0_24px_48px_rgba(0,0,0,0.5)]" />
          {ownership && (
            <div className="flex items-center gap-2.5 rounded-md border border-line bg-surface px-3 py-2.5">
              <span className="h-2 w-2 rounded-full bg-steam" />
              <span className="text-[13px] leading-[18px]">
                In your Steam library
                <br />
                <span className="text-muted">{steamHours} hours played</span>
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-[18px] lg:pt-10">
          <h1 className="font-display text-5xl font-black leading-[0.97] tracking-[-0.035em] text-white lg:text-[64px]">{game.title}</h1>
          <p className="text-base text-soft">
            {[game.year, game.developer && <>Developed by <span className="font-semibold text-white">{game.developer}</span></>]
              .filter(Boolean)
              .map((part, i) => (
                <span key={i}>
                  {i > 0 && " · "}
                  {part}
                </span>
              ))}
          </p>
          {game.summary && <p className="max-w-[560px] text-base leading-[26px] text-soft">{game.summary}</p>}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1.5">
              {tags.map((t) => (
                <span key={t} className="rounded bg-surface px-2.5 py-1 text-[13px] text-muted">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="lg:pt-10">
          <GameActions
            game={{ id: game.id, title: game.title, year: game.year, coverUrl: game.coverUrl, steamHours }}
            initial={{
              played: Boolean(userGame?.played),
              liked: Boolean(userGame?.liked),
              backlog: Boolean(userGame?.backlog),
              rating: userGame?.rating ?? null,
              status: userGame?.status ?? null,
              favourite: Boolean(userGame?.favouriteRank),
            }}
            lists={lists.map((l) => ({ id: l.id, name: l.name, has: l.items.length > 0 }))}
          />
        </div>
      </section>

      <section className="flex flex-col gap-16 px-6 pb-20 lg:flex-row lg:pl-[368px] lg:pr-20">
        <div className="flex flex-1 flex-col">
          <SectionHeader title="Your play history" />
          {logs.length === 0 && <p className="py-6 text-[15px] text-muted">You haven&apos;t logged this game yet.</p>}
          {logs.map((log) => (
            <div key={log.id} className="group flex gap-5 border-b border-line py-5">
              <div className="flex w-11 shrink-0 flex-col items-center">
                <span className="text-[11px] font-bold tracking-[0.1em] text-muted">
                  {log.playedOn.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
                </span>
                <span className="font-display text-[26px] font-extrabold leading-7">{String(log.playedOn.getDate()).padStart(2, "0")}</span>
                <span className="text-[11px] text-muted">{log.playedOn.getFullYear()}</span>
              </div>
              <div className="flex flex-1 flex-col gap-1.5">
                <span className="text-[13px] text-muted">
                  <Stars rating={log.rating} /> {log.liked && <span className="text-like">♥ </span>}
                  {[statusLabel(log.status), log.replay && "Replay", log.hours && `${log.hours}h`, log.platform && `on ${log.platform}`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {log.review && <p className="whitespace-pre-line text-[15px] leading-[23px] text-soft">{log.review}</p>}
              </div>
              <DeleteLogButton id={log.id} />
            </div>
          ))}
        </div>
        {ownership && (
          <div className="flex w-full flex-col gap-5 lg:w-[300px] lg:shrink-0">
            <SectionHeader title="From Steam" />
            {ownership.achievementsTotal ? (
              <div className="flex flex-col gap-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Achievements</span>
                  <span className="font-semibold">
                    {ownership.achievementsDone} / {ownership.achievementsTotal}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-line">
                  <div
                    className="h-1.5 rounded-full bg-primary"
                    style={{ width: `${((ownership.achievementsDone ?? 0) / ownership.achievementsTotal) * 100}%` }}
                  />
                </div>
              </div>
            ) : null}
            <Row label="Total playtime" value={hoursText(ownership.playtimeMinutes)} />
            <Row label="Last played" value={timeAgo(ownership.lastPlayedAt)} />
            <Row label="Hours, last 2 weeks" value={hoursText(ownership.playtime2Weeks)} />
          </div>
        )}
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
