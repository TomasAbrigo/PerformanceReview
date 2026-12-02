import { asc, eq, sql } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import {
  adminAuditLog,
  appAccessPerson,
  appAccessRole,
  person,
} from "@/db/schema";
import { DomainError } from "@/lib/domain-error";
import { requireHr } from "@/modules/actor/access";
import type { ActorContext } from "@/modules/actor/types";
import { isUuid } from "@/lib/uuid";
import { mayEnter } from "./rule";

export class AccessNotFoundError extends DomainError<"not_found"> {}

const DIRECTION = "direction";

/** Whether the actor may enter the app (the allowlist of Admin Access). */
export async function actorMayEnter(
  db: DbOrTx,
  actor: ActorContext,
): Promise<boolean> {
  if (actor.role === "hr") return true;
  const [personGranted, directionGranted] = await Promise.all([
    actor.personId && isUuid(actor.personId)
      ? db
          .select({ id: appAccessPerson.personId })
          .from(appAccessPerson)
          .where(eq(appAccessPerson.personId, actor.personId))
          .then((rows) => rows.length > 0)
      : false,
    db
      .select({ role: appAccessRole.role })
      .from(appAccessRole)
      .where(eq(appAccessRole.role, DIRECTION))
      .then((rows) => rows.length > 0),
  ]);
  return mayEnter(actor, { personGranted, directionGranted });
}

export type AccessPerson = {
  id: string;
  displayName: string;
  granted: boolean;
};
export type AccessList = { people: AccessPerson[]; directionGranted: boolean };

/** Every person (by name) with whether they may enter, and Direction's switch. */
export async function listAccess(db: DbOrTx): Promise<AccessList> {
  const [people, roles] = await Promise.all([
    db
      .select({
        id: person.id,
        displayName: person.displayName,
        granted: sql<boolean>`${appAccessPerson.personId} is not null`,
      })
      .from(person)
      .leftJoin(appAccessPerson, eq(appAccessPerson.personId, person.id))
      .orderBy(asc(person.displayName), asc(person.id)),
    db
      .select({ role: appAccessRole.role })
      .from(appAccessRole)
      .where(eq(appAccessRole.role, DIRECTION)),
  ]);
  return { people, directionGranted: roles.length > 0 };
}

const audit = (
  tx: DbOrTx,
  actor: ActorContext,
  allowed: boolean,
  target: { targetId?: string; targetKey?: string },
) =>
  tx.insert(adminAuditLog).values({
    actorPersonId: actor.personId,
    action: allowed ? "access.grant" : "access.revoke",
    targetType: "app_access",
    ...target,
  });

/** People grants or revokes a person's access; a no-op change is not audited. */
export async function setPersonAccess(
  db: DbOrTx,
  actor: ActorContext,
  personId: string,
  allowed: boolean,
): Promise<void> {
  requireHr(actor);
  if (!isUuid(personId)) throw new AccessNotFoundError("not_found");
  await db.transaction(async (tx) => {
    const [found] = await tx
      .select({ id: person.id })
      .from(person)
      .where(eq(person.id, personId));
    if (!found) throw new AccessNotFoundError("not_found");
    const changed = allowed
      ? await tx
          .insert(appAccessPerson)
          .values({ personId, grantedBy: actor.personId })
          .onConflictDoNothing()
          .returning({ id: appAccessPerson.personId })
      : await tx
          .delete(appAccessPerson)
          .where(eq(appAccessPerson.personId, personId))
          .returning({ id: appAccessPerson.personId });
    if (changed.length) await audit(tx, actor, allowed, { targetId: personId });
  });
}

/** People grants or revokes the Direction role's access. */
export async function setDirectionAccess(
  db: DbOrTx,
  actor: ActorContext,
  allowed: boolean,
): Promise<void> {
  requireHr(actor);
  await db.transaction(async (tx) => {
    const changed = allowed
      ? await tx
          .insert(appAccessRole)
          .values({ role: DIRECTION, grantedBy: actor.personId })
          .onConflictDoNothing()
          .returning({ role: appAccessRole.role })
      : await tx
          .delete(appAccessRole)
          .where(eq(appAccessRole.role, DIRECTION))
          .returning({ role: appAccessRole.role });
    if (changed.length)
      await audit(tx, actor, allowed, { targetKey: DIRECTION });
  });
}
