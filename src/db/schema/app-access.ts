import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { person } from "./people";

/**
 * Admin Access (#148): the allowlist of who may enter the app. People (hr)
 * always may; anybody else needs a row here, by person, or, for Direction
 * (which acts without a person), by role. Every change is also written to
 * `admin_audit_log`.
 */
export const appAccessPerson = pgTable("app_access_person", {
  personId: uuid("person_id")
    .primaryKey()
    .references(() => person.id, { onDelete: "cascade" }),
  /** Person People acted as when granting; null without one. */
  grantedBy: uuid("granted_by"),
  grantedAt: timestamp("granted_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Roles granted as a whole: today only `direction`. */
export const appAccessRole = pgTable("app_access_role", {
  role: text("role").primaryKey(),
  grantedBy: uuid("granted_by"),
  grantedAt: timestamp("granted_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
