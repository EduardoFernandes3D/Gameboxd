import Link from "next/link";
import { Suspense } from "react";
import { Cover } from "@/components/Cover";
import { SyncButton } from "@/components/SteamControls";
import { Empty, Loading, PageTitle, Stars } from "@/components/ui";
import { db } from "@/lib/db";
import { hoursText, timeAgo } from "@/lib/format";
import { getCurrentUser } from "@/lib/user";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "unlogged", label: "Played, not logged" },
  { value: "never", label: "Never played" },
  { value: "logged", label: "Logged" },
  { value: "backlog", label: "Backlog" },
];
const SORTS = [
  { value: "hours", label: "Most played" },
  { value: "recent", label: "Recently played" },
  { value: "title", label: "A–Z" },
];

export default function LibraryPage({ searchParams }: PageProps<"/library">) {
  return (
    <Suspense fallback={<Loading />}>
      <Library searchParams={searchParams} />
    </Suspense>
  );
}

async function Library({ searchParams }: { searchParams: PageProps<"/library">["searchParams"] }) {
  const sp = await searchParams;
  const filter = typeof sp.filter === "string" ? sp.filter : "all";
  const sort = typeof sp.sort === "string" ? sp.sort : "hours";
  const user = await getCurrentUser();

  if (!user.steamId) {
    return (
      <div className="flex flex-col">
        <PageTitle>Library</PageTitle>
        <div className="px-6 lg:px-20">
          <Empty>
            Your library shows the games you own on Steam.{" "}
            <Link href="/settings" className="text-primary">
              Connect Steam
            </Link>{" "}
            to fill it in.
          </Empty>
        </div>
      </div>
    );
  }

  const [owned, userGames, logged] = await Promise.all([
    db.steamOwnership.findMany({ where: { userId: user.id }, include: { game: true } }),
    db.userGame.findMany({ where: { userId: user.id } }),
    db.log.findMany({ where: { userId: user.id }, select: { gameId: true }, distinct: ["gameId"] }),
  ]);
  const ugBy = new Map(userGames.map((u) => [u.gameId, u]));
  const loggedSet = new Set(logged.map((l) => l.gameId));

  const counts = {
    all: owned.length,
    unlogged: owned.filter((o) => o.playtimeMinutes > 0 && !loggedSet.has(o.gameId)).length,
    never: owned.filter((o) => o.playtimeMinutes === 0 && !ugBy.get(o.gameId)?.played).length,
    logged: owned.filter((o) => loggedSet.has(o.gameId)).length,
    backlog: owned.filter((o) => ugBy.get(o.gameId)?.backlog).length,
  } as Record<string, number>;

  let items = owned.filter((o) => {
    if (filter === "unlogged") return o.playtimeMinutes > 0 && !loggedSet.has(o.gameId);
    if (filter === "never") return o.playtimeMinutes === 0 && !ugBy.get(o.gameId)?.played;
    if (filter === "logged") return loggedSet.has(o.gameId);
    if (filter === "backlog") return ugBy.get(o.gameId)?.backlog;
    return true;
  });
  items = items.sort((a, b) => {
    if (sort === "title") return a.game.title.localeCompare(b.game.title);
    if (sort === "recent") return (b.lastPlayedAt?.getTime() ?? 0) - (a.lastPlayedAt?.getTime() ?? 0);
    return b.playtimeMinutes - a.playtimeMinutes;
  });

  const link = (p: Record<string, string>) => `/library?${new URLSearchParams({ filter, sort, ...p })}`;

  return (
    <div className="flex flex-col">
      <PageTitle
        right={
          <div className="flex items-center gap-2.5 text-[13px] font-semibold">
            <span className="text-muted">Sort</span>
            {SORTS.map((s) => (
              <Link key={s.value} href={link({ sort: s.value })} className={`rounded-md px-3 py-2 ${s.value === sort ? "bg-surface text-text" : "text-muted hover:text-text"}`}>
                {s.label}
              </Link>
            ))}
            <SyncButton />
          </div>
        }
      >
        Library
      </PageTitle>
      <p className="-mt-4 flex items-center gap-2 px-6 pb-6 text-sm text-muted lg:px-20">
        <span className="h-[7px] w-[7px] rounded-full bg-steam" />
        {owned.length} games from Steam · synced {timeAgo(user.lastSteamSync)}
      </p>
      <div className="flex flex-wrap gap-2 px-6 pb-7 text-[13px] font-semibold lg:px-20">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={link({ filter: f.value })}
            className={`rounded-full px-3.5 py-2 ${f.value === filter ? "bg-text text-bg" : "border border-line text-text hover:border-muted"}`}
          >
            {f.label}{" "}
            <span className={f.value === filter ? "" : f.value === "never" || f.value === "backlog" ? "text-backlog" : f.value === "unlogged" ? "text-primary" : "text-muted"}>
              {counts[f.value]}
            </span>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-x-4 gap-y-6 px-6 pb-20 sm:grid-cols-5 lg:grid-cols-8 lg:px-20">
        {items.length === 0 && <Empty>Nothing here.</Empty>}
        {items.map((o) => {
          const ug = ugBy.get(o.gameId);
          const never = o.playtimeMinutes === 0 && !ug?.played;
          return (
            <Link key={o.gameId} href={`/game/${o.game.key}`} className="group flex flex-col gap-2">
              <Cover title={o.game.title} src={o.game.coverUrl} dim={never} className="transition group-hover:shadow-[0_0_0_2px_#FFB224]" />
              <div className="flex justify-between text-[13px]">
                <span className={`font-semibold ${never ? "text-muted" : "text-text"}`}>{hoursText(o.playtimeMinutes)}</span>
                {ug?.rating ? (
                  <Stars rating={ug.rating} />
                ) : never ? (
                  <span className="font-semibold text-backlog">{ug?.backlog ? "Backlog" : "Never played"}</span>
                ) : !loggedSet.has(o.gameId) ? (
                  <span className="font-semibold text-muted group-hover:text-primary">Log it</span>
                ) : null}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
