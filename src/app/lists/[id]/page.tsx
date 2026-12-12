import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Cover } from "@/components/Cover";
import { Empty, Loading, PageTitle } from "@/components/ui";
import { deleteList } from "@/app/actions";
import { db } from "@/lib/db";

export default function ListPage({ params }: PageProps<"/lists/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <ListView params={params} />
    </Suspense>
  );
}

async function ListView({ params }: { params: PageProps<"/lists/[id]">["params"] }) {
  const { id } = await params;
  const list = await db.list.findUnique({
    where: { id },
    include: { items: { orderBy: { position: "asc" }, include: { game: true } } },
  });
  if (!list) notFound();
  const remove = deleteList.bind(null, list.id);
  return (
    <div className="flex flex-col">
      <PageTitle
        right={
          <form action={remove}>
            <button className="text-sm text-muted hover:text-like">Delete list</button>
          </form>
        }
      >
        {list.name}
      </PageTitle>
      {list.description && <p className="-mt-3 max-w-[640px] px-6 pb-8 text-[15px] leading-[23px] text-soft lg:px-20">{list.description}</p>}
      <div className="grid grid-cols-3 gap-5 px-6 pb-20 sm:grid-cols-4 lg:grid-cols-6 lg:px-20">
        {list.items.length === 0 && <Empty>Add games from any game page with “Add to lists…”.</Empty>}
        {list.items.map((item, i) => (
          <Link key={item.gameId} href={`/game/${item.game.key}`} className="flex flex-col gap-2">
            <Cover title={item.game.title} src={item.game.coverUrl} titleSize="text-lg" />
            {list.ranked && <span className="font-display text-2xl font-black text-primary">{i + 1}</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}
