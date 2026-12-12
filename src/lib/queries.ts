import { db } from "./db";

export async function recentLogs(userId: string, take = 6) {
  return db.log.findMany({
    where: { userId },
    orderBy: [{ playedOn: "desc" }, { createdAt: "desc" }],
    include: { game: true },
    take,
  });
}

export async function yearStats(userId: string) {
  const start = new Date(new Date().getFullYear(), 0, 1);
  const [yearLogs, reviews, steam] = await Promise.all([
    db.log.findMany({ where: { userId, playedOn: { gte: start } }, select: { gameId: true } }),
    db.log.count({ where: { userId, review: { not: null } } }),
    db.steamOwnership.aggregate({ where: { userId }, _sum: { playtimeMinutes: true }, _count: true }),
  ]);
  return {
    gamesThisYear: new Set(yearLogs.map((l) => l.gameId)).size,
    reviews,
    steamMinutes: steam._sum.playtimeMinutes ?? 0,
    steamOwned: steam._count,
  };
}

/** Owned on Steam with zero playtime and never marked as played. */
export async function neverPlayed(userId: string, take?: number) {
  const played = await db.userGame.findMany({ where: { userId, played: true }, select: { gameId: true } });
  return db.steamOwnership.findMany({
    where: { userId, playtimeMinutes: 0, gameId: { notIn: played.map((p) => p.gameId) } },
    include: { game: true },
    orderBy: { game: { title: "asc" } },
    take,
  });
}
