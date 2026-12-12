// Fills the database with example data so every screen has something to show.
// Run with: npm run demo   (wipe it again with: npm run db:reset)
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const cover = (id: number) => `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`;
const hero = (id: number) => `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/library_hero.jpg`;

const GAMES = [
  { appId: 1145350, title: "Hades II", year: 2025, developer: "Supergiant Games", genres: "Action, Roguelike", summary: "Battle beyond the Underworld using dark sorcery to take on the Titan of Time in this bewitching sequel to the award-winning rogue-like dungeon crawler." },
  { appId: 753640, title: "Outer Wilds", year: 2019, developer: "Mobius Digital", genres: "Adventure, Exploration", summary: "An open world mystery about a solar system trapped in an endless time loop." },
  { appId: 2379780, title: "Balatro", year: 2024, developer: "LocalThunk", genres: "Roguelike, Card game", summary: "A poker-inspired roguelike deck builder about creating powerful synergies and winning big." },
  { appId: 1030300, title: "Hollow Knight: Silksong", year: 2025, developer: "Team Cherry", genres: "Metroidvania, Action", summary: "Discover a vast, haunted kingdom as Hornet, princess-protector of Hallownest." },
  { appId: 632470, title: "Disco Elysium", year: 2019, developer: "ZA/UM", genres: "RPG, Detective", summary: "A groundbreaking role playing game. You're a detective with a unique skill system at your disposal and a whole city to carve your path across." },
  { appId: 504230, title: "Celeste", year: 2018, developer: "Maddy Makes Games", genres: "Platformer", summary: "Help Madeline survive her inner demons on her journey to the top of Celeste Mountain." },
  { appId: 553420, title: "TUNIC", year: 2022, developer: "Andrew Shouldice", genres: "Action, Adventure", summary: "Explore a land filled with lost legends, ancient powers, and ferocious monsters in an isometric action game about a small fox on a big adventure." },
  { appId: 413150, title: "Stardew Valley", year: 2016, developer: "ConcernedApe", genres: "Simulation, RPG", summary: "You've inherited your grandfather's old farm plot in Stardew Valley." },
  { appId: 1086940, title: "Baldur's Gate 3", year: 2023, developer: "Larian Studios", genres: "RPG, Strategy", summary: "Gather your party and return to the Forgotten Realms in a tale of fellowship and betrayal." },
  { appId: 1091500, title: "Cyberpunk 2077", year: 2020, developer: "CD PROJEKT RED", genres: "RPG, Open world", summary: "An open-world, action-adventure RPG set in the dark future of Night City." },
  { appId: 367520, title: "Hollow Knight", year: 2017, developer: "Team Cherry", genres: "Metroidvania, Action", summary: "Forge your own path in Hollow Knight! An epic action adventure through a vast ruined kingdom of insects and heroes." },
  { appId: 1145360, title: "Hades", year: 2020, developer: "Supergiant Games", genres: "Action, Roguelike", summary: "Defy the god of the dead as you hack and slash out of the Underworld in this rogue-like dungeon crawler." },
];

// [appId, playtime minutes, minutes last 2 weeks, days since last played]
const OWNED: [number, number, number, number | null][] = [
  [2379780, 5280, 300, 0], [1145350, 3852, 390, 2], [1086940, 3120, 0, 120], [1030300, 2490, 600, 0],
  [1091500, 2220, 0, 300], [753640, 1344, 0, 30], [632470, 1140, 0, 400], [367520, 2700, 0, 700],
  [1145360, 4100, 0, 800], [553420, 0, 0, null], [413150, 0, 0, null],
];

const day = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000);

async function main() {
  const user = (await db.user.findFirst()) ?? (await db.user.create({ data: { name: "Du" } }));
  await db.user.update({
    where: { id: user.id },
    data: { name: "Du", bio: "Roguelikes, metroidvanias and anything with a good soundtrack.", steamId: "demo", lastSteamSync: day(0) },
  });

  const ids: Record<number, string> = {};
  for (const g of GAMES) {
    const row = await db.game.upsert({
      where: { steamAppId: g.appId },
      update: {},
      create: {
        key: `steam-${g.appId}`,
        steamAppId: g.appId,
        title: g.title,
        year: g.year,
        developer: g.developer,
        genres: g.genres,
        summary: g.summary,
        platforms: "PC",
        coverUrl: cover(g.appId),
        backdropUrl: hero(g.appId),
        detailsFetchedAt: new Date(),
      },
    });
    ids[g.appId] = row.id;
  }

  for (const [appId, minutes, twoWeeks, last] of OWNED) {
    const data = { playtimeMinutes: minutes, playtime2Weeks: twoWeeks, lastPlayedAt: last === null ? null : day(last) };
    await db.steamOwnership.upsert({
      where: { userId_gameId: { userId: user.id, gameId: ids[appId] } },
      update: data,
      create: { userId: user.id, gameId: ids[appId], ...data, achievementsDone: appId === 1145350 ? 38 : null, achievementsTotal: appId === 1145350 ? 49 : null, achievementsFetchedAt: appId === 1145350 ? new Date() : null },
    });
  }

  await db.log.deleteMany({ where: { userId: user.id } });
  const logs = [
    { appId: 1030300, d: 0, status: "COMPLETED", hours: 41.5, rating: 8, liked: true, review: "Worth every year of the wait. Pharloom is meaner than Hallownest and I loved being punished by it." },
    { appId: 2379780, d: 9, status: "PLAYING", hours: 88, rating: 8, liked: true },
    { appId: 1145350, d: 14, status: "COMPLETED", hours: 64.2, rating: 10, liked: true, review: "Somehow tighter than the first one. Every run feels like a new argument with the same family, and I keep wanting to have it one more time." },
    { appId: 753640, d: 27, status: "COMPLETED", hours: 22.4, rating: 9, replay: true },
    { appId: 504230, d: 40, status: "ABANDONED", hours: 9, rating: 7, platform: "Nintendo Switch" },
    { appId: 632470, d: 200, status: "COMPLETED", hours: 19, rating: 10, liked: true, review: "The best writing I've ever read in a game." },
    { appId: 1145350, d: 220, status: "SHELVED", hours: 21, rating: 8, review: "Waiting for 1.0 before I go further." },
  ];
  for (const l of logs) {
    await db.log.create({
      data: {
        userId: user.id,
        gameId: ids[l.appId],
        playedOn: day(l.d),
        status: l.status,
        hours: l.hours,
        rating: l.rating,
        liked: l.liked ?? false,
        replay: l.replay ?? false,
        review: l.review ?? null,
        platform: l.platform ?? "PC · Steam",
      },
    });
  }

  const state: [number, Record<string, unknown>][] = [
    [1030300, { played: true, liked: true, rating: 8, status: "COMPLETED", favouriteRank: 4 }],
    [2379780, { played: true, liked: true, rating: 8, status: "PLAYING" }],
    [1145350, { played: true, liked: true, rating: 10, status: "COMPLETED", favouriteRank: 3 }],
    [753640, { played: true, rating: 9, status: "COMPLETED", favouriteRank: 2 }],
    [504230, { played: true, rating: 7, status: "ABANDONED" }],
    [632470, { played: true, liked: true, rating: 10, status: "COMPLETED", favouriteRank: 1 }],
    [553420, { backlog: true }],
  ];
  for (const [appId, data] of state) {
    await db.userGame.upsert({
      where: { userId_gameId: { userId: user.id, gameId: ids[appId] } },
      update: data,
      create: { userId: user.id, gameId: ids[appId], ...data },
    });
  }

  await db.list.deleteMany({ where: { userId: user.id } });
  const brain = await db.list.create({
    data: { userId: user.id, name: "Games that rewired my brain", ranked: true, description: "The ones I still think about in the shower. Knowledge is the only upgrade in half of these." },
  });
  for (const [i, appId] of [632470, 753640, 1145350, 1030300, 553420].entries()) {
    await db.listItem.create({ data: { listId: brain.id, gameId: ids[appId], position: i + 1 } });
  }
  const couch = await db.list.create({ data: { userId: user.id, name: "Couch co-op night", description: "For when friends come over and nobody wants to read a tutorial." } });
  for (const [i, appId] of [2379780, 413150, 504230, 1086940].entries()) {
    await db.listItem.create({ data: { listId: couch.id, gameId: ids[appId], position: i + 1 } });
  }
  console.log("Demo data added.");
}

main().finally(() => db.$disconnect());
