/**
 * Container start-up (T14): apply migrations, then load the fictional demo data
 * only when the database is empty, so data on the volume survives restarts.
 * Bundled to dist/bootstrap.cjs by `pnpm db:bundle` (no tsx in the runtime image).
 */
import { sql } from "drizzle-orm";
import { createDatabase, databasePath, runMigrations } from "./client";
import { professionals } from "./schema";
import { seed } from "./seed";

const db = createDatabase();
runMigrations(db);

const row = db.select({ n: sql<number>`count(*)` }).from(professionals).get();
if ((row?.n ?? 0) === 0) {
  console.log(`[bootstrap] empty database, seeded ${databasePath()}:`, seed(db));
} else {
  console.log(`[bootstrap] existing data kept in ${databasePath()}`);
}
