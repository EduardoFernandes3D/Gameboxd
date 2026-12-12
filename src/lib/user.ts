import { connection } from "next/server";
import { db } from "./db";

// v1 is single-user: the first user in the database is "you".
// When friends join later, this becomes "the signed-in user".
export async function getCurrentUser() {
  // Personal data is always read at request time, never baked into the build.
  await connection();
  const existing = await db.user.findFirst({ orderBy: { createdAt: "asc" } });
  if (existing) return existing;
  return db.user.create({ data: { name: "Player" } });
}
