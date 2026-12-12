// IGDB (owned by Twitch) — optional. When TWITCH_CLIENT_ID and
// TWITCH_CLIENT_SECRET are set, search covers every game on every platform.
// Docs: https://api-docs.igdb.com/

let token: { value: string; expiresAt: number } | null = null;

export function igdbConfigured() {
  return Boolean(process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET);
}

async function accessToken() {
  if (token && token.expiresAt > Date.now() + 60_000) return token.value;
  const res = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${process.env.TWITCH_CLIENT_ID}&client_secret=${process.env.TWITCH_CLIENT_SECRET}&grant_type=client_credentials`,
    { method: "POST", cache: "no-store" },
  );
  if (!res.ok) throw new Error(`Twitch auth failed (${res.status})`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return token.value;
}

async function query<T>(endpoint: string, body: string): Promise<T> {
  const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: "POST",
    headers: {
      "Client-ID": process.env.TWITCH_CLIENT_ID!,
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "text/plain",
    },
    body,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`IGDB request failed (${res.status})`);
  return res.json() as Promise<T>;
}

export type IgdbGame = {
  id: number;
  name: string;
  summary?: string;
  first_release_date?: number;
  cover?: { image_id: string };
  artworks?: { image_id: string }[];
  screenshots?: { image_id: string }[];
  genres?: { name: string }[];
  platforms?: { abbreviation?: string; name: string }[];
  involved_companies?: { developer: boolean; company: { name: string } }[];
  external_games?: { category?: number; external_game_source?: number; uid?: string }[];
};

const FIELDS =
  "fields name,summary,first_release_date,cover.image_id,artworks.image_id,screenshots.image_id,genres.name,platforms.abbreviation,platforms.name,involved_companies.developer,involved_companies.company.name,external_games.category,external_games.external_game_source,external_games.uid;";

export async function igdbSearch(term: string) {
  const safe = term.replace(/"/g, "");
  return query<IgdbGame[]>("games", `search "${safe}"; ${FIELDS} where version_parent = null; limit 20;`);
}

export async function igdbGame(id: number) {
  const [g] = await query<IgdbGame[]>("games", `${FIELDS} where id = ${id};`);
  return g ?? null;
}

export function igdbImage(imageId: string, size: "t_cover_big" | "t_1080p" | "t_screenshot_big") {
  return `https://images.igdb.com/igdb/image/upload/${size}/${imageId}.jpg`;
}

/** Converts an IGDB game into the fields we store on Game. */
export function fromIgdb(g: IgdbGame) {
  // Steam is external source 1 (older API: category 1)
  const steamUid = g.external_games?.find(
    (e) => (e.external_game_source ?? e.category) === 1,
  )?.uid;
  const backdrop = g.artworks?.[0]?.image_id ?? g.screenshots?.[0]?.image_id;
  return {
    igdbId: g.id,
    steamAppId: steamUid && /^\d+$/.test(steamUid) ? Number(steamUid) : null,
    title: g.name,
    summary: g.summary ?? null,
    year: g.first_release_date ? new Date(g.first_release_date * 1000).getUTCFullYear() : null,
    developer: g.involved_companies?.find((c) => c.developer)?.company.name ?? null,
    coverUrl: g.cover ? igdbImage(g.cover.image_id, "t_cover_big") : null,
    backdropUrl: backdrop ? igdbImage(backdrop, "t_1080p") : null,
    genres: (g.genres ?? []).map((x) => x.name).slice(0, 3).join(", "),
    platforms: (g.platforms ?? []).map((p) => p.abbreviation ?? p.name).slice(0, 6).join(", "),
  };
}
