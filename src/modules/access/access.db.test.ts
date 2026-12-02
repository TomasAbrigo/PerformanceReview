import { asc, eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb, db } from "@/db/client";
import { adminAuditLog, person } from "@/db/schema";
import type { ActorContext } from "@/modules/actor/types";
import {
  actorMayEnter,
  listAccess,
  setDirectionAccess,
  setPersonAccess,
} from "./service";

const hr: ActorContext = { personId: null, role: "hr" };
const created: string[] = [];

async function newPerson(displayName: string): Promise<string> {
  const [{ id }] = await db
    .insert(person)
    .values({ displayName })
    .returning({ id: person.id });
  created.push(id);
  return id;
}

async function reset() {
  await db.execute(
    sql`TRUNCATE app_access_person, app_access_role, admin_audit_log`,
  );
  if (created.length) {
    await db.delete(person).where(inArray(person.id, created.splice(0)));
  }
}

beforeEach(reset);
afterAll(async () => {
  await reset();
  await closeDb();
});

describe("Admin Access", () => {
  it("blocks everybody but People until granted, then lets them in", async () => {
    const ana = await newPerson("Ana Access");
    const manager: ActorContext = { personId: ana, role: "manager" };
    const direction: ActorContext = { personId: null, role: "direction" };

    expect(await actorMayEnter(db, hr)).toBe(true);
    expect(await actorMayEnter(db, manager)).toBe(false);
    expect(await actorMayEnter(db, direction)).toBe(false);

    await setPersonAccess(db, hr, ana, true);
    await setDirectionAccess(db, hr, true);
    expect(await actorMayEnter(db, manager)).toBe(true);
    expect(await actorMayEnter(db, direction)).toBe(true);

    await setPersonAccess(db, hr, ana, false);
    await setDirectionAccess(db, hr, false);
    expect(await actorMayEnter(db, manager)).toBe(false);
    expect(await actorMayEnter(db, direction)).toBe(false);
  });

  it("lists every person with their access and the Direction switch", async () => {
    const ana = await newPerson("Ana Access");
    const bruno = await newPerson("Bruno Access");
    await setPersonAccess(db, hr, bruno, true);
    const list = await listAccess(db);
    const mine = list.people.filter((p) => created.includes(p.id));
    expect(mine).toEqual([
      { id: ana, displayName: "Ana Access", granted: false },
      { id: bruno, displayName: "Bruno Access", granted: true },
    ]);
    expect(list.directionGranted).toBe(false);
  });

  it("is idempotent and audits only real changes", async () => {
    const ana = await newPerson("Ana Access");
    await setPersonAccess(db, hr, ana, true);
    await setPersonAccess(db, hr, ana, true);
    await setPersonAccess(db, hr, ana, false);
    const rows = await db
      .select()
      .from(adminAuditLog)
      .where(eq(adminAuditLog.targetType, "app_access"))
      .orderBy(asc(adminAuditLog.createdAt));
    expect(rows.map((r) => [r.action, r.targetId])).toEqual([
      ["access.grant", ana],
      ["access.revoke", ana],
    ]);
  });

  it("only People may change access", async () => {
    const ana = await newPerson("Ana Access");
    const manager: ActorContext = { personId: ana, role: "manager" };
    await expect(setPersonAccess(db, manager, ana, true)).rejects.toThrow(
      "forbidden",
    );
    await expect(setDirectionAccess(db, manager, true)).rejects.toThrow(
      "forbidden",
    );
  });

  it("rejects an unknown person", async () => {
    await expect(
      setPersonAccess(db, hr, "00000000-0000-4000-8000-00000000dead", true),
    ).rejects.toThrow("not_found");
  });
});
