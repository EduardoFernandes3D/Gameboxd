"use client";

import { useActionState } from "react";
import { connectSteam, disconnectSteam, syncSteam, type SteamState } from "@/app/actions";

export function SyncButton() {
  const [state, action, pending] = useActionState<SteamState>(syncSteam, null);
  return (
    <form action={action} className="flex items-center gap-2">
      <button disabled={pending} className="btn-ghost !rounded-md !py-2 !text-[13px]">
        {pending ? "Syncing…" : "↻ Sync now"}
      </button>
      {state && <span className={`text-xs ${state.ok ? "text-steam" : "text-like"}`}>{state.message}</span>}
    </form>
  );
}

export function ConnectSteamForm({ keyConfigured }: { keyConfigured: boolean }) {
  const [state, action, pending] = useActionState(connectSteam, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm text-muted">Your Steam profile link, custom URL name, or SteamID</span>
        <input name="steam" required placeholder="https://steamcommunity.com/id/yourname" className="field" disabled={!keyConfigured} />
      </label>
      <div className="flex items-center gap-3">
        <button disabled={pending || !keyConfigured} className="btn-primary">
          {pending ? "Connecting…" : "Connect Steam"}
        </button>
        {state && <span className={`text-sm ${state.ok ? "text-steam" : "text-like"}`}>{state.message}</span>}
      </div>
    </form>
  );
}

export function DisconnectSteamButton() {
  return (
    <form action={disconnectSteam}>
      <button className="text-sm text-muted hover:text-like">Disconnect</button>
    </form>
  );
}
