// Steam Web API client. Docs: https://partner.steamgames.com/doc/webapi
// Needs STEAM_API_KEY. The person's profile "Game details" must be Public,
// otherwise Steam returns an empty library.

const API = "https://api.steampowered.com";
const STORE = "https://store.steampowered.com";

export function steamConfigured() {
  return Boolean(process.env.STEAM_API_KEY);
}

function key() {
  const k = process.env.STEAM_API_KEY;
  if (!k) throw new Error("STEAM_API_KEY is not set in .env");
  return k;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Steam request failed (${res.status})`);
  return res.json() as Promise<T>;
}

export function steamCover(appId: number) {
  return `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`;
}
export function steamHero(appId: number) {
  return `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`;
}

/**
 * Accepts a 64-bit SteamID, a profile URL (/profiles/<id> or /id/<vanity>)
 * or a bare vanity name, and returns the 64-bit SteamID.
 */
export async function resolveSteamId(input: string): Promise<string> {
  const value = input.trim().replace(/\/+$/, "");
  const fromProfiles = value.match(/profiles\/(\d{17})/);
  if (fromProfiles) return fromProfiles[1];
  if (/^\d{17}$/.test(value)) return value;
  const vanity = value.match(/\/id\/([^/]+)/)?.[1] ?? value;
  const data = await getJson<{ response: { success: number; steamid?: string } }>(
    `${API}/ISteamUser/ResolveVanityURL/v1/?key=${key()}&vanityurl=${encodeURIComponent(vanity)}`,
  );
  if (data.response.success !== 1 || !data.response.steamid) {
    throw new Error(`Couldn't find a Steam profile called "${vanity}"`);
  }
  return data.response.steamid;
}

export type OwnedGame = {
  appid: number;
  name: string;
  playtime_forever: number;
  playtime_2weeks?: number;
  rtime_last_played?: number;
};

export async function getOwnedGames(steamId: string): Promise<OwnedGame[]> {
  const data = await getJson<{ response: { game_count?: number; games?: OwnedGame[] } }>(
    `${API}/IPlayerService/GetOwnedGames/v1/?key=${key()}&steamid=${steamId}&include_appinfo=1&include_played_free_games=1`,
  );
  if (!data.response.games) {
    throw new Error(
      "Steam returned no games. Make sure your Steam profile's \"Game details\" privacy is set to Public.",
    );
  }
  return data.response.games;
}

export async function getPlayerSummary(steamId: string) {
  const data = await getJson<{ response: { players: { personaname: string; avatarfull: string }[] } }>(
    `${API}/ISteamUser/GetPlayerSummaries/v2/?key=${key()}&steamids=${steamId}`,
  );
  return data.response.players[0] ?? null;
}

export async function getAchievements(steamId: string, appId: number) {
  try {
    const data = await getJson<{
      playerstats: { success: boolean; achievements?: { achieved: number }[] };
    }>(`${API}/ISteamUserStats/GetPlayerAchievements/v1/?key=${key()}&steamid=${steamId}&appid=${appId}`);
    const list = data.playerstats.achievements;
    if (!data.playerstats.success || !list) return null;
    return { done: list.filter((a) => a.achieved).length, total: list.length };
  } catch {
    return null; // games without achievements return an error
  }
}

/** Store details (no key needed): description, developer, release year, genres. */
export async function getAppDetails(appId: number) {
  type Details = {
    name: string;
    short_description?: string;
    developers?: string[];
    release_date?: { date?: string };
    genres?: { description: string }[];
    platforms?: { windows?: boolean; mac?: boolean; linux?: boolean };
  };
  const data = await getJson<Record<string, { success: boolean; data?: Details }>>(
    `${STORE}/api/appdetails?appids=${appId}&l=english`,
  );
  const d = data[String(appId)];
  if (!d?.success || !d.data) return null;
  const year = d.data.release_date?.date?.match(/(\d{4})/)?.[1];
  return {
    title: d.data.name,
    summary: d.data.short_description ? decodeEntities(d.data.short_description) : null,
    developer: d.data.developers?.[0] ?? null,
    year: year ? Number(year) : null,
    genres: (d.data.genres ?? []).map((g) => g.description).slice(0, 3).join(", "),
  };
}

export type StoreSearchItem = { id: number; name: string; tiny_image?: string };

/** Steam store search (no key needed). Used when IGDB isn't configured. */
export async function storeSearch(term: string): Promise<StoreSearchItem[]> {
  const data = await getJson<{ items?: StoreSearchItem[] }>(
    `${STORE}/api/storesearch/?term=${encodeURIComponent(term)}&cc=us&l=en`,
  );
  return data.items ?? [];
}

function decodeEntities(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}
