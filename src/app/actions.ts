"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/user";
import { resolveSteamId } from "@/lib/steam";
import { syncSteamLibrary } from "@/lib/steam-sync";
import { STATUSES } from "@/lib/format";

async function upsertUserGame(gameId: string, data: Record<string, unknown>) {
  const user = await getCurrentUser();
  await db.userGame.upsert({
    where: { userId_gameId: { userId: user.id, gameId } },
    update: data,
    create: { userId: user.id, gameId, ...data },
  });
}

export async function toggleFlag(gameId: string, flag: "played" | "liked" | "backlog") {
  const user = await getCurrentUser();
  const current = await db.userGame.findUnique({ where: { userId_gameId: { userId: user.id, gameId } } });
  const next = !current?.[flag];
  const extra = flag === "played" && next ? { backlog: false } : {};
  await upsertUserGame(gameId, { [flag]: next, ...extra });
  revalidatePath("/", "layout");
}

export async function setRating(gameId: string, rating: number | null) {
  const value = rating && rating >= 1 && rating <= 10 ? Math.round(rating) : null;
  await upsertUserGame(gameId, { rating: value, ...(value ? { played: true, backlog: false } : {}) });
  revalidatePath("/", "layout");
}

export async function setStatus(gameId: string, status: string) {
  if (!STATUSES.some((s) => s.value === status)) return;
  await upsertUserGame(gameId, { status, played: true, backlog: false });
  revalidatePath("/", "layout");
}

export async function saveLog(formData: FormData) {
  const user = await getCurrentUser();
  const gameId = String(formData.get("gameId"));
  const status = String(formData.get("status") || "COMPLETED");
  const ratingRaw = Number(formData.get("rating") || 0);
  const rating = ratingRaw >= 1 && ratingRaw <= 10 ? ratingRaw : null;
  const hoursRaw = String(formData.get("hours") || "").replace(",", ".");
  const hours = hoursRaw ? Number(hoursRaw) : null;
  const liked = formData.get("liked") === "on";
  const playedOn = formData.get("playedOn") ? new Date(String(formData.get("playedOn")) + "T12:00:00") : new Date();

  await db.log.create({
    data: {
      userId: user.id,
      gameId,
      playedOn,
      replay: formData.get("replay") === "on",
      status: STATUSES.some((s) => s.value === status) ? status : "COMPLETED",
      platform: String(formData.get("platform") || "") || null,
      hours: hours !== null && Number.isFinite(hours) ? hours : null,
      rating,
      liked,
      review: String(formData.get("review") || "").trim() || null,
    },
  });
  await upsertUserGame(gameId, {
    played: true,
    backlog: false,
    status,
    ...(rating ? { rating } : {}),
    ...(liked ? { liked: true } : {}),
  });
  revalidatePath("/", "layout");
}

export async function deleteLog(logId: string) {
  const user = await getCurrentUser();
  await db.log.deleteMany({ where: { id: logId, userId: user.id } });
  revalidatePath("/", "layout");
}

export async function toggleFavourite(gameId: string) {
  const user = await getCurrentUser();
  const current = await db.userGame.findUnique({ where: { userId_gameId: { userId: user.id, gameId } } });
  if (current?.favouriteRank) {
    await upsertUserGame(gameId, { favouriteRank: null });
  } else {
    const favs = await db.userGame.count({ where: { userId: user.id, favouriteRank: { not: null } } });
    if (favs >= 4) throw new Error("You already have four favourites. Remove one first.");
    await upsertUserGame(gameId, { favouriteRank: favs + 1, played: true });
  }
  revalidatePath("/", "layout");
}

export async function createList(formData: FormData) {
  const user = await getCurrentUser();
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  const list = await db.list.create({
    data: {
      userId: user.id,
      name,
      description: String(formData.get("description") || "").trim(),
      ranked: formData.get("ranked") === "on",
    },
  });
  const gameId = String(formData.get("gameId") || "");
  if (gameId) await db.listItem.create({ data: { listId: list.id, gameId, position: 1 } });
  revalidatePath("/", "layout");
  redirect(`/lists/${list.id}`);
}

export async function toggleListItem(listId: string, gameId: string) {
  const existing = await db.listItem.findUnique({ where: { listId_gameId: { listId, gameId } } });
  if (existing) {
    await db.listItem.delete({ where: { listId_gameId: { listId, gameId } } });
  } else {
    const count = await db.listItem.count({ where: { listId } });
    await db.listItem.create({ data: { listId, gameId, position: count + 1 } });
  }
  await db.list.update({ where: { id: listId }, data: { updatedAt: new Date() } });
  revalidatePath("/", "layout");
}

export async function deleteList(listId: string) {
  const user = await getCurrentUser();
  await db.list.deleteMany({ where: { id: listId, userId: user.id } });
  revalidatePath("/", "layout");
  redirect("/lists");
}

export async function saveProfile(formData: FormData) {
  const user = await getCurrentUser();
  await db.user.update({
    where: { id: user.id },
    data: {
      name: String(formData.get("name") || "").trim() || user.name,
      bio: String(formData.get("bio") || "").trim(),
    },
  });
  revalidatePath("/", "layout");
}

export type SteamState = { ok: boolean; message: string } | null;

export async function connectSteam(_prev: SteamState, formData: FormData): Promise<SteamState> {
  const user = await getCurrentUser();
  try {
    const steamId = await resolveSteamId(String(formData.get("steam") || ""));
    await db.user.update({ where: { id: user.id }, data: { steamId } });
    const count = await syncSteamLibrary(user.id, steamId);
    revalidatePath("/", "layout");
    return { ok: true, message: `Connected. Imported ${count} games from Steam.` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function syncSteam(): Promise<SteamState> {
  const user = await getCurrentUser();
  if (!user.steamId) return { ok: false, message: "Connect Steam first." };
  try {
    const count = await syncSteamLibrary(user.id, user.steamId);
    revalidatePath("/", "layout");
    return { ok: true, message: `Synced ${count} games.` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function disconnectSteam() {
  const user = await getCurrentUser();
  await db.steamOwnership.deleteMany({ where: { userId: user.id } });
  await db.user.update({ where: { id: user.id }, data: { steamId: null, lastSteamSync: null } });
  revalidatePath("/", "layout");
}
