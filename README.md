# Gameboxd

A personal diary for the games you play, inspired by how Letterboxd works for films.
Log what you play, rate it in half stars, like it, review it, keep a diary, make lists,
and see the games you own on Steam.

The design lives in the Paper file **Gameboxd — Design v1** (direction A, "TV at night").

## What's in v1

- **Home**: what you logged recently, your year in numbers, and Steam games you own but never played
- **Game pages**: Played / Like / Backlog, half-star rating, status, your play history, Steam hours and achievements
- **Log / review**: date, replay, status (Playing, Completed, 100%, Shelved, Abandoned), platform, hours, review, rating, like
- **Diary**: every log grouped by month, filterable by year
- **Library**: your Steam games with filters for *played but not logged*, *never played*, *logged* and *backlog*
- **Lists** (ranked or not), **profile** with four favourites and your ratings spread, **settings**
- **Search**: the Steam store out of the box, or IGDB (every platform) if you add Twitch keys

It's single-user for now: the app treats the first person in the database as you.
Every table already has a user id, so adding sign-in for friends later doesn't need a data rewrite.

## Run it

Needs [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
cp .env.example .env      # on Windows: copy .env.example .env
npm run setup             # creates the local database (prisma/dev.db)
npm run demo              # optional: example games, logs and lists
npm run dev
```

Then open http://localhost:3000.

To start over with an empty database: `npm run db:reset`.

## Connect Steam

1. Get a Steam Web API key at https://steamcommunity.com/dev/apikey (any domain name works, e.g. `localhost`).
2. Put it in `.env` as `STEAM_API_KEY="..."` and restart `npm run dev`.
3. In Steam, set **Profile → Edit Profile → Privacy Settings → Game details** to **Public**.
   Steam returns no games otherwise.
4. In Gameboxd go to **Settings → Connections**, paste your Steam profile link, and press **Connect Steam**.

Your library and hours are imported. Press **Sync now** on the Library page to refresh them.
Achievements are fetched for a game the first time you open its page, then once a day.

> If you ran `npm run demo`, the demo pretends Steam is connected. Run `npm run db:reset` before connecting your real account.

## Optional: IGDB for all platforms

Without it, search only finds games on the Steam store. With it, search covers console games too.

1. Create an app at https://dev.twitch.tv/console/apps (OAuth redirect: `http://localhost`).
2. Put its Client ID and a new secret in `.env` as `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET`.

## Tech

Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS 4, Prisma with SQLite.
Moving to Postgres later (for the public version) is a one-line change in `prisma/schema.prisma`.

## Not in v1 yet

- Sign-in and friends (activity feed, following)
- Xbox, PlayStation and Epic. See the plan doc for what each platform allows.
