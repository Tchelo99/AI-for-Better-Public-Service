/** Applies pending migrations to DATABASE_PATH. Usage: pnpm db:migrate */
import { createDatabase, databasePath, runMigrations } from "./client";

const db = createDatabase();
runMigrations(db);
console.log(`Migrations applied: ${databasePath()}`);
