/**
 * Drizzle tables. They mirror the Zod schemas in lib/brief.ts (the source of truth):
 * nested brief content is stored as JSON and parsed back with Zod when read.
 * SQLite now; switch the dialect to Postgres later.
 */
import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type {
  Brief,
  BriefStatus,
  DeclineReason,
  DraftCitation,
  Profession,
} from "@/lib/brief";

export const professionals = sqliteTable("professionals", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  profession: text("profession").$type<Profession>().notNull(),
  specialties: text("specialties", { mode: "json" }).$type<string[]>().notNull(),
  wilaya: text("wilaya").notNull(),
  verified: integer("verified", { mode: "boolean" }).notNull().default(false),
  /** Demo data only: always true. */
  fictional: integer("fictional", { mode: "boolean" }).notNull().default(true),
});

export const briefs = sqliteTable(
  "briefs",
  {
    id: text("id").primaryKey(),
    professionalId: text("professional_id")
      .notNull()
      .references(() => professionals.id),
    /** Denormalised from content.kind for filtering. */
    kind: text("kind").$type<Profession>().notNull(),
    clientFirstName: text("client_first_name").notNull(),
    wilaya: text("wilaya").notNull(),
    summary: text("summary").notNull(),
    receivedAt: text("received_at").notNull(),
    status: text("status").$type<BriefStatus>().notNull().default("new"),
    declineReason: text("decline_reason", { mode: "json" }).$type<DeclineReason>(),
    content: text("content", { mode: "json" }).$type<Brief>().notNull(),
  },
  (t) => [index("briefs_professional_status_idx").on(t.professionalId, t.status)],
);

/**
 * One consent record per brief. A brief without a consent row is never listed
 * (FR-10): queries inner-join this table.
 */
export const consents = sqliteTable("consents", {
  briefId: text("brief_id")
    .primaryKey()
    .references(() => briefs.id),
  givenAt: text("given_at").notNull(),
  scope: text("scope").notNull(),
});

export const cases = sqliteTable("cases", {
  id: text("id").primaryKey(),
  briefId: text("brief_id")
    .notNull()
    .unique()
    .references(() => briefs.id),
  professionalId: text("professional_id")
    .notNull()
    .references(() => professionals.id),
  acceptedAt: text("accepted_at").notNull(),
  status: text("status").$type<"open">().notNull().default("open"),
});

export const drafts = sqliteTable("drafts", {
  id: text("id").primaryKey(),
  caseId: text("case_id")
    .notNull()
    .references(() => cases.id),
  kind: text("kind").$type<"mise_en_demeure">().notNull(),
  title: text("title").notNull(),
  bodyMarkdown: text("body_markdown").notNull(),
  citations: text("citations", { mode: "json" }).$type<DraftCitation[]>().notNull(),
  model: text("model").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});
