import Link from "next/link";
import { Suspense } from "react";
import { Cover } from "@/components/Cover";
import { Empty, Loading, PageTitle, Stars } from "@/components/ui";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/user";
import { statusLabel } from "@/lib/format";

export default function DiaryPage({ searchParams }: PageProps<"/diary">) {
  return (
    <Suspense fallback={<Loading />}>
      <Diary searchParams={searchParams} />
    </Suspense>
  );
}

async function Diary({ searchParams }: { searchParams: PageProps<"/diary">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const all = await db.log.findMany({
    where: { userId: user.id },
    orderBy: [{ playedOn: "desc" }, { createdAt: "desc" }],
    include: { game: true },
  });
  const years = [...new Set(all.map((l) => l.playedOn.getFullYear()))];
  const year = typeof sp.year === "string" ? sp.year : String(years[0] ?? new Date().getFullYear());
  const logs = year === "all" ? all : all.filter((l) => String(l.playedOn.getFullYear()) === year);

  const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
  return (
    <div className="flex flex-col">
      <PageTitle
        right={
          <div className="flex gap-2 text-[13px] font-semibold">
            {[...years.map(String), "all"].map((y) => (
              <Link
                key={y}
                href={`/diary?year=${y}`}
                className={`rounded-full px-3 py-[7px] ${y === year ? "bg-text text-bg" : "border border-line text-muted hover:text-text"}`}
              >
                {y === "all" ? "All time" : y}
              </Link>
            ))}
          </div>
        }
      >
        Diary
      </PageTitle>

      <div className="hidden items-center gap-5 border-y border-line px-6 py-2.5 text-[11px] font-bold tracking-[0.12em] text-muted md:flex lg:px-20">
        <span className="w-[72px] shrink-0">MONTH</span>
        <span className="w-11 shrink-0">DAY</span>
        <span className="flex-1">GAME</span>
        <span className="w-[150px] shrink-0">STATUS</span>
        <span className="w-[130px] shrink-0">PLATFORM</span>
        <span className="w-16 shrink-0 text-right">HOURS</span>
        <span className="w-[110px] shrink-0">RATING</span>
        <span className="w-6 shrink-0">♥</span>
        <span className="w-6 shrink-0" />
      </div>
      <div className="flex flex-col px-6 pb-20 lg:px-20">
        {logs.length === 0 && <Empty>No diary entries yet.</Empty>}
        {logs.map((log, i) => {
          const showMonth = i === 0 || monthKey(logs[i - 1].playedOn) !== monthKey(log.playedOn);
          return (
            <Link key={log.id} href={`/game/${log.game.key}`} className="flex items-center gap-5 border-b border-line py-3 hover:bg-surface/40">
              <div className="w-[72px] shrink-0">
                {showMonth && (
                  <div className="flex flex-col items-center rounded bg-surface py-1.5">
                    <span className="text-[11px] font-bold tracking-[0.1em] text-muted">
                      {log.playedOn.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
                    </span>
                    <span className="font-display text-lg font-extrabold">{log.playedOn.getFullYear()}</span>
                  </div>
                )}
              </div>
              <span className="w-11 shrink-0 font-display text-2xl font-extrabold">{String(log.playedOn.getDate()).padStart(2, "0")}</span>
              <div className="flex flex-1 items-center gap-3.5">
                <Cover title={log.game.title} src={log.game.coverUrl} className="w-9 shrink-0 !rounded-[3px]" titleSize="text-[0px]" />
                <span className="text-base font-bold">
                  {log.game.title} <span className="font-normal text-muted">{log.game.year}</span>
                </span>
              </div>
              <span className="hidden w-[150px] shrink-0 text-sm md:block">
                {statusLabel(log.status)}
                {log.replay ? " · Replay" : ""}
              </span>
              <span className="hidden w-[130px] shrink-0 text-sm text-muted md:block">{log.platform}</span>
              <span className="hidden w-16 shrink-0 text-right text-sm md:block">{log.hours ?? ""}</span>
              <span className="w-[110px] shrink-0 text-[15px]">
                <Stars rating={log.rating} />
              </span>
              <span className="hidden w-6 shrink-0 text-like md:block">{log.liked ? "♥" : ""}</span>
              <span className="hidden w-6 shrink-0 text-sm text-muted md:block" title={log.review ? "Has a review" : ""}>
                {log.review ? "≡" : ""}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
