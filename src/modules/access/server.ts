import { cache } from "react";
import { db } from "@/db/client";
import { getActor } from "@/modules/actor/server";
import { ForbiddenError } from "@/modules/actor/access";
import { actorMayEnter } from "./service";

/** Whether the current actor may enter the app (once per request). */
export const currentActorMayEnter = cache(async (): Promise<boolean> =>
  actorMayEnter(db, await getActor()),
);

/**
 * Server actions of the screens (goals, assessments, analysis) call this
 * first: a blocked actor never reaches the module, even without the page.
 */
export async function requireAppAccess(): Promise<void> {
  if (!(await currentActorMayEnter())) throw new ForbiddenError("forbidden");
}

/** The current actor, once they pass the allowlist (else `forbidden`). */
export async function enteringActor() {
  await requireAppAccess();
  return getActor();
}
