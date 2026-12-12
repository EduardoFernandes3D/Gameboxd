import Link from "next/link";
import { Suspense } from "react";
import { Cover } from "@/components/Cover";
import { Empty, Loading } from "@/components/ui";
import { searchGames } from "@/lib/games";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/user";

export default function GamesPage({ searchParams }: PageProps<"/games">) {
  return (
    <Suspense fallback={<Loading />}>
      <Games searchParams={searchParams} />
    </Suspense>
  );
}

async function Games({ searchParams }: { searchParams: PageProps<"/games">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const logging = sp.log === "1";

  return (
    <div className="flex flex-col">
      <form className="flex flex-col gap-3.5 px-6 pb-6 pt-12 lg:px-20">
        {logging && <span className="label !text-primary">Log a game · find it first</span>}
        <div className="flex items-center gap-4 border-b-2 border-primary pb-3.5">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#8E96A3" strokeWidth="2.2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            name="q"
            defaultValue={q}
            autoFocus
            placeholder="Search games"
            className="w-full bg-transparent font-display text-4xl font-black tracking-[-0.03em] text-white outline-none placeholder:text-line lg:text-5xl"
          />
        </div>
      </form>
      {q ? <Results q={q} /> : <Browse />}
    </div>
  );
}

async function Results({ q }: { q: string }) {
  const user = await getCurrentUser();
  const { results, source, error } = await searchGames(q);
  const keys = results.map((r) => r.key);
  const known = await db.game.findMany({
    where: { key: { in: keys } },
    include: {
      userGames: { where: { userId: user.id } },
      ownerships: { where: { userId: user.id } },
    },
  });
  const byKey = new Map(known.map((g) => [g.key, g]));

  return (
    <div className="flex flex-col px-6 pb-20 lg:px-20">
      <span className="pb-4 text-[13px] text-muted">
        {results.length} games · game data from {source}
        {error && <span className="text-like"> · {error}</span>}
      </span>
      {results.length === 0 && <Empty>No games found for “{q}”.</Empty>}
      {results.map((r) => {
        const g = byKey.get(r.key);
        const ug = g?.userGames[0];
        return (
          <Link key={r.key} href={`/game/${r.key}`} className="flex items-center gap-5 border-b border-line py-4 hover:bg-surface/40">
            <Cover title={r.title} src={r.coverUrl} className="w-[60px] shrink-0" titleSize="text-[0px]" />
            <div className="flex flex-1 flex-col gap-1">
              <span className="text-lg font-bold">
                {r.title} {r.year && <span className="font-normal text-muted">{r.year}</span>}
              </span>
              {r.subtitle && <span className="text-sm text-muted">{r.subtitle}</span>}
            </div>
            <span className="hidden w-[150px] shrink-0 text-[13px] font-semibold text-steam sm:block">
              {g?.ownerships.length ? "● Owned on Steam" : ""}
            </span>
            <span className="w-[110px] shrink-0 text-right text-[15px]">
              {ug?.rating ? (
                <span className="text-primary">{"★".repeat(Math.floor(ug.rating / 2)) + (ug.rating % 2 ? "½" : "")}</span>
              ) : ug?.played ? (
                <span className="text-[13px] font-semibold text-muted">Played</span>
              ) : ug?.backlog ? (
                <span className="text-[13px] font-semibold text-backlog">In backlog</span>
              ) : null}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

async function Browse() {
  const user = await getCurrentUser();
  const recent = await db.steamOwnership.findMany({
    where: { userId: user.id, lastPlayedAt: { not: null } },
    orderBy: { lastPlayedAt: "desc" },
    include: { game: true },
    take: 12,
  });
  return (
    <div className="flex flex-col gap-4 px-6 pb-20 lg:px-20">
      {recent.length > 0 ? (
        <>
          <h2 className="label border-b border-line pb-2.5">Recently played on Steam</h2>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {recent.map((o) => (
              <Link key={o.gameId} href={`/game/${o.game.key}`}>
                <Cover title={o.game.title} src={o.game.coverUrl} />
              </Link>
            ))}
          </div>
        </>
      ) : (
        <Empty>Type a game&apos;s name to find it.</Empty>
      )}
    </div>
  );
}
