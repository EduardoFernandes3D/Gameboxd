"use client";

import { useOptimistic, useRef, useTransition } from "react";
import { setRating, setStatus, toggleFavourite, toggleFlag, toggleListItem } from "@/app/actions";
import { STATUSES } from "@/lib/format";
import { LogDialog, type LogGame } from "./LogDialog";
import { StarInput } from "./StarInput";

type State = {
  played: boolean;
  liked: boolean;
  backlog: boolean;
  rating: number | null;
  status: string | null;
  favourite: boolean;
};

export function GameActions({
  game,
  initial,
  lists,
}: {
  game: LogGame;
  initial: State;
  lists: { id: string; name: string; has: boolean }[];
}) {
  const [state, setOptimistic] = useOptimistic(initial, (s: State, patch: Partial<State>) => ({ ...s, ...patch }));
  const [, start] = useTransition();
  const listRef = useRef<HTMLDialogElement>(null);

  const act = (patch: Partial<State>, fn: () => Promise<void>) =>
    start(async () => {
      setOptimistic(patch);
      await fn();
    });

  return (
    <div className="flex w-full flex-col rounded-lg border border-line bg-surface/90 lg:w-[300px] lg:shrink-0">
      <div className="flex justify-around px-3 pb-4 pt-5">
        <ActionButton
          label={state.played ? "Played" : "Play"}
          on={state.played}
          color="text-primary"
          onClick={() => act({ played: !state.played }, () => toggleFlag(game.id, "played"))}
          icon={
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2" y="6" width="20" height="12" rx="6" />
              <path d="M7 10v4M5 12h4" />
              <circle cx="16" cy="11" r="1" fill="currentColor" />
              <circle cx="18" cy="13" r="1" fill="currentColor" />
            </svg>
          }
        />
        <ActionButton
          label={state.liked ? "Liked" : "Like"}
          on={state.liked}
          color="text-like"
          onClick={() => act({ liked: !state.liked }, () => toggleFlag(game.id, "liked"))}
          icon={
            <svg width="30" height="30" viewBox="0 0 24 24" fill={state.liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
              <path d="M12 21s-7.5-4.6-9.5-9.3C1.2 8.4 3.3 5 6.8 5c2 0 3.4 1.1 4.2 2.4h2C13.8 6.1 15.2 5 17.2 5c3.5 0 5.6 3.4 4.3 6.7C19.5 16.4 12 21 12 21z" />
            </svg>
          }
        />
        <ActionButton
          label="Backlog"
          on={state.backlog}
          color="text-backlog"
          onClick={() => act({ backlog: !state.backlog }, () => toggleFlag(game.id, "backlog"))}
          icon={
            <svg width="30" height="30" viewBox="0 0 24 24" fill={state.backlog ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
              <path d="M6 3h12v18l-6-4-6 4z" />
            </svg>
          }
        />
      </div>
      <div className="flex flex-col items-center gap-1.5 border-t border-line p-4">
        <span className="text-xs text-muted">{state.rating ? "Rated" : "Rate"}</span>
        <StarInput value={state.rating} onChange={(v) => act({ rating: v, ...(v ? { played: true, backlog: false } : {}) }, () => setRating(game.id, v))} />
      </div>
      <label className="flex items-center justify-between border-t border-line px-5 py-3.5 text-sm">
        <span className="text-muted">Status</span>
        <select
          value={state.status ?? ""}
          onChange={(e) => act({ status: e.target.value, played: true }, () => setStatus(game.id, e.target.value))}
          className="bg-transparent text-right font-semibold text-text outline-none"
        >
          <option value="" disabled>
            Not set
          </option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value} className="bg-surface">
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <LogDialog
        game={game}
        defaultStatus={state.status}
        defaultLiked={state.liked}
        triggerLabel={state.played ? "Review or log again…" : "Review or log…"}
        triggerClassName="w-full border-t border-line px-5 py-3.5 text-center text-sm hover:text-primary"
      />
      <button onClick={() => listRef.current?.showModal()} className="border-t border-line px-5 py-3.5 text-center text-sm hover:text-primary">
        Add to lists…
      </button>
      <button
        onClick={() => act({ favourite: !state.favourite }, () => toggleFavourite(game.id).catch((e) => alert(e.message)))}
        className="border-t border-line px-5 py-3.5 text-center text-sm text-muted hover:text-text"
      >
        {state.favourite ? "★ In your four favourites" : "Add to favourites"}
      </button>

      <dialog ref={listRef} className="m-auto w-[min(420px,calc(100vw-24px))] rounded-[10px] border border-line bg-surface p-0 text-text backdrop:bg-black/70">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <span className="label">Add to lists</span>
          <button onClick={() => listRef.current?.close()} className="text-xl text-muted" aria-label="Close">
            ×
          </button>
        </div>
        <div className="flex flex-col py-2">
          {lists.length === 0 && <p className="px-6 py-3 text-sm text-muted">You don&apos;t have any lists yet.</p>}
          {lists.map((l) => (
            <button
              key={l.id}
              onClick={() => start(() => toggleListItem(l.id, game.id))}
              className="flex items-center justify-between px-6 py-3 text-left text-sm hover:bg-bg"
            >
              {l.name}
              <span className={l.has ? "text-primary" : "text-muted"}>{l.has ? "✓ Added" : "+ Add"}</span>
            </button>
          ))}
        </div>
        <a href={`/lists/new?game=${game.id}`} className="block border-t border-line px-6 py-4 text-center text-sm font-semibold text-primary">
          + New list with this game
        </a>
      </dialog>
    </div>
  );
}

function ActionButton({
  label,
  on,
  color,
  icon,
  onClick,
}: {
  label: string;
  on: boolean;
  color: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className={`flex w-[72px] flex-col items-center gap-1.5 ${on ? color : "text-muted hover:text-text"}`}>
      {icon}
      <span className="text-xs font-semibold">{label}</span>
    </button>
  );
}
