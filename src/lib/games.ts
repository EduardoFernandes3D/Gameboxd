import { db } from "./db";
import { fromIgdb, igdbConfigured, igdbGame, igdbSearch } from "./igdb";
import { getAppDetails, steamCover, steamHero, storeSearch } from "./steam";

export type SearchResult = {
  key: string;
  title: string;
  year?: number | null;
  subtitle?: string | null;
  coverUrl?: string | null;
};

/** Search: IGDB when configured, otherwise the Steam store, plus games already saved locally. */
export async function searchGames(term: string): Promise<{ results: SearchResult[]; source: string; error?: string }> {
  const q = term.trim();
  if (!q) return { results: [], source: "none" };

  const local = await db.game.findMany({
    where: { title: { contains: q } },
    take: 10,
    orderBy: { title: "asc" },
  });
  const results: SearchResult[] = local.map((g) => ({
    key: g.key,
    title: g.title,
    year: g.year,
    subtitle: [g.developer, g.platforms].filter(Boolean).join(" · "),
    coverUrl: g.coverUrl,
  }));
  const seen = new Set(local.flatMap((g) => [g.key, g.steamAppId ? `steam-${g.steamAppId}` : ""]));

  try {
    if (igdbConfigured()) {
      for (const g of await igdbSearch(q)) {
        const data = fromIgdb(g);
        const key = `igdb-${g.id}`;
        if (seen.has(key) || (data.steamAppId && seen.has(`steam-${data.steamAppId}`))) continue;
        results.push({
          key,
          title: data.title,
          year: data.year,
          subtitle: [data.developer, data.platforms].filter(Boolean).join(" · "),
          coverUrl: data.coverUrl,
        });
      }
      return { results, source: "IGDB" };
    }
    for (const item of await storeSearch(q)) {
      const key = `steam-${item.id}`;
      if (seen.has(key)) continue;
      results.push({ key, title: item.name, subtitle: "Steam", coverUrl: steamCover(item.id) });
    }
    return { results, source: "Steam store" };
  } catch (e) {
    return { results, source: "local", error: (e as Error).message };
  }
}

/** Returns the saved game for a key, creating it from Steam or IGDB if it's new. */
export async function getOrCreateGame(key: string) {
  const existing = await db.game.findUnique({ where: { key } });
  if (existing) return existing;

  const [source, rawId] = key.split("-");
  const id = Number(rawId);
  if (!Number.isInteger(id)) return null;

  if (source === "steam") {
    const byApp = await db.game.findUnique({ where: { steamAppId: id } });
    if (byApp) return byApp;
    const details = await getAppDetails(id).catch(() => null);
    if (!details) return null;
    return db.game.create({
      data: {
        key,
        steamAppId: id,
        title: details.title,
        summary: details.summary,
        developer: details.developer,
        year: details.year,
        genres: details.genres,
        platforms: "PC",
        coverUrl: steamCover(id),
        backdropUrl: steamHero(id),
        detailsFetchedAt: new Date(),
      },
    });
  }

  if (source === "igdb" && igdbConfigured()) {
    const g = await igdbGame(id);
    if (!g) return null;
    const data = fromIgdb(g);
    if (data.steamAppId) {
      const byApp = await db.game.findUnique({ where: { steamAppId: data.steamAppId } });
      if (byApp) return db.game.update({ where: { id: byApp.id }, data: { ...data, detailsFetchedAt: new Date() } });
    }
    return db.game.create({ data: { key, ...data, detailsFetchedAt: new Date() } });
  }
  return null;
}

/** Steam-synced games start with just a name; fill in the details the first time the page opens. */
export async function ensureDetails(gameId: string) {
  const game = await db.game.findUnique({ where: { id: gameId } });
  if (!game || game.detailsFetchedAt || !game.steamAppId) return game;
  const details = await getAppDetails(game.steamAppId).catch(() => null);
  return db.game.update({
    where: { id: gameId },
    data: {
      detailsFetchedAt: new Date(),
      ...(details && {
        summary: details.summary,
        developer: details.developer,
        year: details.year,
        genres: details.genres,
      }),
    },
  });
}
