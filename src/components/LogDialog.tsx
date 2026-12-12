"use client";

import { useRef, useState, useTransition } from "react";
import { saveLog } from "@/app/actions";
import { PLATFORMS, STATUSES } from "@/lib/format";
import { Cover } from "./Cover";
import { StarInput } from "./StarInput";

export type LogGame = {
  id: string;
  title: string;
  year: number | null;
  coverUrl: string | null;
  steamHours: number | null;
};

export function LogDialog({
  game,
  triggerLabel,
  triggerClassName,
  defaultStatus,
  defaultLiked,
}: {
  game: LogGame;
  triggerLabel: string;
  triggerClassName?: string;
  defaultStatus?: string | null;
  defaultLiked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [liked, setLiked] = useState(Boolean(defaultLiked));
  const [status, setStatus] = useState(defaultStatus ?? "COMPLETED");
  const [pending, start] = useTransition();
  const dateRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          // Default the date to "today" in the player's own time zone.
          const now = new Date();
          const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
          if (dateRef.current) {
            dateRef.current.value = local;
            dateRef.current.max = local;
          }
          ref.current?.showModal();
        }}
        className={triggerClassName}
      >
        {triggerLabel}
      </button>
      <dialog
        ref={ref}
        className="m-auto w-[min(720px,calc(100vw-24px))] rounded-[10px] border border-line bg-surface p-0 text-text shadow-[0_40px_80px_rgba(0,0,0,0.6)] backdrop:bg-black/70"
      >
        <form
          action={(fd) =>
            start(async () => {
              await saveLog(fd);
              ref.current?.close();
              setRating(null);
            })
          }
        >
          <input type="hidden" name="gameId" value={game.id} />
          <input type="hidden" name="rating" value={rating ?? ""} />
          <input type="hidden" name="status" value={status} />
          <div className="flex items-center justify-between border-b border-line px-7 py-4">
            <span className="label">I played…</span>
            <button type="button" onClick={() => ref.current?.close()} className="text-xl text-muted hover:text-text" aria-label="Close">
              ×
            </button>
          </div>
          <div className="flex gap-7 p-7">
            <div className="hidden w-[150px] shrink-0 flex-col gap-2.5 sm:flex">
              <Cover title={game.title} src={game.coverUrl} titleSize="text-[17px]" />
              {game.steamHours ? <span className="text-xs leading-[17px] text-muted">Hours filled in from Steam</span> : null}
            </div>
            <div className="flex flex-1 flex-col gap-[18px]">
              <h2 className="font-display text-[30px] font-black leading-8 tracking-[-0.02em] text-white">
                {game.title} {game.year && <span className="font-sans text-lg font-normal text-muted">{game.year}</span>}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <label className="flex items-center gap-2">
                  Played on
                  <input ref={dateRef} type="date" name="playedOn" required className="field !w-auto !py-1.5 font-semibold text-primary" />
                </label>
                <label className="flex items-center gap-2 text-muted">
                  <input type="checkbox" name="replay" className="h-4 w-4 accent-[#FFB224]" /> Replay
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStatus(s.value)}
                    className={`rounded-full px-3 py-[7px] text-[13px] ${
                      status === s.value ? "bg-primary font-bold text-on-primary" : "border border-line font-semibold text-muted hover:text-text"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <label className="flex flex-1 flex-col gap-1.5">
                  <span className="text-xs text-muted">Platform</span>
                  <select name="platform" defaultValue={game.steamHours !== null ? "PC · Steam" : ""} className="field">
                    <option value="">—</option>
                    {PLATFORMS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label className="flex w-[140px] flex-col gap-1.5">
                  <span className="text-xs text-muted">Hours played</span>
                  <input name="hours" inputMode="decimal" defaultValue={game.steamHours || ""} className="field" />
                </label>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-muted">Review</span>
                <textarea name="review" rows={4} placeholder="Add a review…" className="field resize-y text-[15px] leading-[23px]" />
              </label>
              <div className="flex items-center justify-between pt-1.5">
                <div className="flex items-center gap-6">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-muted">Rating</span>
                    <StarInput value={rating} onChange={setRating} size={26} />
                  </div>
                  <label className="flex cursor-pointer flex-col items-center gap-0.5">
                    <span className="text-xs text-muted">Like</span>
                    <input type="checkbox" name="liked" checked={liked} onChange={(e) => setLiked(e.target.checked)} className="peer sr-only" />
                    <span className={`text-2xl ${liked ? "text-like" : "text-line"}`}>♥</span>
                  </label>
                </div>
                <button disabled={pending} className="btn-primary !px-7 !py-3 !text-[15px]">
                  {pending ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}
