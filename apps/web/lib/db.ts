/**
 * Drizzle + SQLite (better-sqlite3). Server-only.
 * DATABASE_PATH defaults to ./data/tajma3t.db (relative to the app folder);
 * in Docker it points at the named volume.
 */
import "server-only";
import { createDatabase } from "@/db/client";

const globalForDb = globalThis as unknown as {
  __tajma3tDb?: ReturnType<typeof createDatabase>;
};

/** One connection per server process (survives dev hot reloads). */
export const db = (globalForDb.__tajma3tDb ??= createDatabase());
