import { Suspense } from "react";
import { ConnectSteamForm, DisconnectSteamButton, SyncButton } from "@/components/SteamControls";
import { Loading } from "@/components/ui";
import { saveProfile } from "@/app/actions";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";
import { igdbConfigured } from "@/lib/igdb";
import { steamConfigured } from "@/lib/steam";
import { getCurrentUser } from "@/lib/user";

export default function SettingsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  const user = await getCurrentUser();
  const owned = await db.steamOwnership.count({ where: { userId: user.id } });
  const keyConfigured = steamConfigured();

  return (
    <div className="flex flex-col gap-16 px-6 pb-20 pt-12 lg:flex-row lg:px-20">
      <div className="flex w-[200px] shrink-0 flex-col gap-1 text-[15px]">
        <h1 className="pb-5 font-display text-[32px] font-black tracking-[-0.03em] text-white">Settings</h1>
        <a href="#profile" className="px-3 py-2 text-muted hover:text-text">Profile</a>
        <a href="#connections" className="px-3 py-2 text-muted hover:text-text">Connections</a>
      </div>
      <div className="flex max-w-[760px] flex-1 flex-col gap-12 lg:pt-[62px]">
        <section id="profile" className="flex flex-col gap-4">
          <h2 className="label">Profile</h2>
          <form action={saveProfile} className="flex flex-col gap-3 rounded-[10px] border border-line bg-surface p-6">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-muted">Name</span>
              <input name="name" defaultValue={user.name} className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-muted">Bio</span>
              <input name="bio" defaultValue={user.bio} placeholder="What do you like to play?" className="field" />
            </label>
            <button className="btn-primary self-start">Save</button>
          </form>
        </section>

        <section id="connections" className="flex flex-col gap-4">
          <h2 className="label">Connections</h2>
          <div className="flex flex-col rounded-[10px] border border-line bg-surface">
            <div className="flex items-center gap-[18px] p-6">
              <div className="flex h-[52px] w-[52px] items-center justify-center rounded-xl bg-[#1B2838]">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ECE9E3" strokeWidth="1.8">
                  <circle cx="16" cy="8" r="4" />
                  <circle cx="16" cy="8" r="1.5" fill="#ECE9E3" />
                  <circle cx="8" cy="16" r="3" />
                  <path d="M2 13l6 3M10.5 14.5l3-3" />
                </svg>
              </div>
              <div className="flex flex-1 flex-col gap-1">
                <span className="text-lg font-bold">Steam</span>
                <span className="text-sm text-muted">
                  {user.steamId ? `SteamID ${user.steamId} · ${owned} games · synced ${timeAgo(user.lastSteamSync)}` : "Not connected"}
                </span>
              </div>
              {user.steamId && (
                <span className="rounded-full bg-steam/15 px-3 py-1.5 text-[13px] font-bold text-steam">Connected</span>
              )}
            </div>
            <div className="flex flex-col gap-4 border-t border-line px-6 py-5">
              {!keyConfigured && (
                <p className="text-sm leading-[21px] text-like">
                  Add your Steam Web API key to the <code>.env</code> file as <code>STEAM_API_KEY</code> (get one at steamcommunity.com/dev/apikey), then restart the app.
                </p>
              )}
              {user.steamId ? (
                <div className="flex items-center justify-between">
                  <SyncButton />
                  <DisconnectSteamButton />
                </div>
              ) : (
                <ConnectSteamForm keyConfigured={keyConfigured} />
              )}
            </div>
            <div className="flex gap-3 rounded-b-[10px] border-t border-line bg-primary/5 px-6 py-4">
              <span className="text-sm font-bold text-primary">i</span>
              <span className="text-sm leading-[21px] text-soft">
                Steam only shares your games if <span className="font-semibold text-text">Game details</span> is set to Public in your Steam privacy settings. Your Steam password never touches Gameboxd.
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-3">
            <span className="label">Coming later</span>
            <div className="flex gap-3">
              {[
                ["Xbox", "Games you've played"],
                ["PlayStation", "Games you've played"],
                ["Epic Games", "Manual import"],
              ].map(([name, note]) => (
                <div key={name} className="flex flex-1 flex-col gap-1 rounded-lg border border-dashed border-line px-[18px] py-4">
                  <span className="text-[15px] font-bold text-muted">{name}</span>
                  <span className="text-[13px] text-muted">{note}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <p className="text-[13px] text-muted">
          Game search uses {igdbConfigured() ? "IGDB" : "the Steam store (add TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET to use IGDB, which covers console games too)"}.
        </p>
      </div>
    </div>
  );
}
