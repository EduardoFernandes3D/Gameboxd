import Link from "next/link";
import { Suspense } from "react";
import { Cover } from "@/components/Cover";
import { Empty, Loading, PageTitle } from "@/components/ui";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";
import { getCurrentUser } from "@/lib/user";

export default function ListsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Lists />
    </Suspense>
  );
}

async function Lists() {
  const user = await getCurrentUser();
  const lists = await db.list.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { items: { orderBy: { position: "asc" }, include: { game: true } } },
  });
  return (
    <div className="flex flex-col">
      <div className="border-b border-line">
        <PageTitle right={<Link href="/lists/new" className="btn-primary">+ New list</Link>}>Lists</PageTitle>
      </div>
      <div className="grid gap-x-16 gap-y-12 px-6 pb-20 pt-10 lg:grid-cols-2 lg:px-20">
        {lists.length === 0 && <Empty>No lists yet. Make one for your all-time favourites, or for couch co-op night.</Empty>}
        {lists.map((list) => (
          <Link key={list.id} href={`/lists/${list.id}`} className="group flex flex-col gap-3.5">
            <div className="relative h-[200px]">
              {list.items.slice(0, 5).map((item, i) => (
                <div key={item.gameId} className="absolute top-0 w-[150px] shadow-[-6px_0_14px_rgba(0,0,0,0.5)]" style={{ left: i * 96, zIndex: i }}>
                  <Cover title={item.game.title} src={item.game.coverUrl} titleSize="text-[0px]" />
                </div>
              ))}
              {list.items.length === 0 && <div className="h-[200px] w-[150px] rounded border border-dashed border-line" />}
            </div>
            <span className="text-xl font-extrabold group-hover:text-primary">{list.name}</span>
            <span className="text-[13px] text-muted">
              {list.ranked ? "Ranked · " : ""}
              {list.items.length} games · updated {timeAgo(list.updatedAt)}
            </span>
            {list.description && <p className="max-w-[520px] text-[15px] leading-[23px] text-soft">{list.description}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
