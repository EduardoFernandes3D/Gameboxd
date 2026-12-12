import { Suspense } from "react";
import { createList } from "@/app/actions";
import { Loading, PageTitle } from "@/components/ui";

export default function NewListPage({ searchParams }: PageProps<"/lists/new">) {
  return (
    <Suspense fallback={<Loading />}>
      <NewList searchParams={searchParams} />
    </Suspense>
  );
}

async function NewList({ searchParams }: { searchParams: PageProps<"/lists/new">["searchParams"] }) {
  const sp = await searchParams;
  const gameId = typeof sp.game === "string" ? sp.game : "";
  return (
    <div className="flex flex-col">
      <PageTitle>New list</PageTitle>
      <form action={createList} className="flex max-w-[640px] flex-col gap-4 px-6 pb-20 lg:px-20">
        <input type="hidden" name="gameId" value={gameId} />
        <label className="flex flex-col gap-1.5">
          <span className="text-sm text-muted">Name</span>
          <input name="name" required autoFocus placeholder="Games that rewired my brain" className="field" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm text-muted">Description</span>
          <textarea name="description" rows={3} className="field" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="ranked" className="h-4 w-4 accent-[#FFB224]" /> Ranked list (numbered)
        </label>
        <button className="btn-primary self-start">Create list</button>
      </form>
    </div>
  );
}
