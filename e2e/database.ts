import { execFileSync } from "node:child_process";
import postgres from "postgres";
import { assertLocalDatabase, e2eDatabaseUrl } from "../src/db/local";

export { e2eDatabaseUrl };

/** Creates the e2e database when it does not exist yet (always a local one). */
export async function ensureDatabase(databaseUrl: string): Promise<void> {
  assertLocalDatabase(databaseUrl);
  const url = new URL(databaseUrl);
  const name = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error(`Unsafe e2e database name "${name}" (letters, digits, _)`);
  }
  // CREATE DATABASE cannot run inside the database being created: go through
  // the server's own `postgres` database.
  url.pathname = "/postgres";
  const sql = postgres(url.toString(), { max: 1, onnotice: () => {} });
  try {
    const [found] =
      await sql`select 1 from pg_database where datname = ${name}`;
    if (!found) await sql.unsafe(`create database "${name}"`);
  } finally {
    await sql.end();
  }
}

/**
 * Creates the e2e database if needed and applies the migrations to it. Runs
 * before the dev server starts (see playwright.config.ts: the server answers
 * pages from this database from its first request) and again in global setup
 * (a reused server skips the first); both are idempotent.
 */
export async function prepareDatabase(
  databaseUrl: string = e2eDatabaseUrl(),
): Promise<void> {
  await ensureDatabase(databaseUrl);
  execFileSync("pnpm", ["db:migrate"], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "inherit",
  });
}

/**
 * Admin Access (#148) is an allowlist: outside People nobody enters until
 * granted. The specs act as managers, employees and Direction to test what
 * each role sees, so the e2e database grants every person (and Direction);
 * e2e/admin-access.spec.ts revokes one to see the block. Idempotent, and
 * cheap enough to call again after a spec creates people.
 */
export async function grantEveryone(
  databaseUrl: string = e2eDatabaseUrl(),
): Promise<void> {
  assertLocalDatabase(databaseUrl);
  const sql = postgres(databaseUrl, { max: 1, onnotice: () => {} });
  try {
    await sql`insert into app_access_person (person_id)
      select id from person on conflict do nothing`;
    await sql`insert into app_access_role (role)
      values ('direction') on conflict do nothing`;
  } finally {
    await sql.end();
  }
}
