import { db } from "./db";
import { getAchievements, getOwnedGames, steamCover, steamHero } from "./steam";

/** Pulls the owned library and playtime from Steam into the database. */
export async function syncSteamLibrary(userId: string, steamId: string) {
  const owned = await getOwnedGames(steamId);
  const now = new Date();

  for (const g of owned) {
    const game = await db.game.upsert({
      where: { steamAppId: g.appid },
      update: {},
      create: {
        key: `steam-${g.appid}`,
        steamAppId: g.appid,
        title: g.name,
        platforms: "PC",
        coverUrl: steamCover(g.appid),
        backdropUrl: steamHero(g.appid),
      },
    });
    const data = {
      playtimeMinutes: g.playtime_forever,
      playtime2Weeks: g.playtime_2weeks ?? 0,
      lastPlayedAt: g.rtime_last_played ? new Date(g.rtime_last_played * 1000) : null,
      syncedAt: now,
    };
    await db.steamOwnership.upsert({
      where: { userId_gameId: { userId, gameId: game.id } },
      update: data,
      create: { userId, gameId: game.id, ...data },
    });
  }

  // Games no longer in the library (refunded, removed) drop out.
  await db.steamOwnership.deleteMany({ where: { userId, syncedAt: { lt: now } } });
  await db.user.update({ where: { id: userId }, data: { lastSteamSync: now } });
  return owned.length;
}

/** Achievements are one request per game, so fetch them lazily and keep them for a day. */
export async function refreshAchievements(userId: string, steamId: string, gameId: string, appId: number) {
  const own = await db.steamOwnership.findUnique({ where: { userId_gameId: { userId, gameId } } });
  if (!own) return null;
  const fresh = own.achievementsFetchedAt && Date.now() - own.achievementsFetchedAt.getTime() < 86_400_000;
  if (fresh) return own;
  const a = await getAchievements(steamId, appId);
  return db.steamOwnership.update({
    where: { userId_gameId: { userId, gameId } },
    data: {
      achievementsFetchedAt: new Date(),
      achievementsDone: a?.done ?? null,
      achievementsTotal: a?.total ?? null,
    },
  });
}
