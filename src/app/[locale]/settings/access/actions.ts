"use server";

import { db } from "@/db/client";
import { actionResult } from "@/lib/action-result";
import { setDirectionAccess, setPersonAccess } from "@/modules/access";
import { getActor, onlyHr } from "@/modules/actor/server";

/** People enables or blocks a person (the service checks hr again and audits). */
export async function setPersonAccessAction(
  personId: string,
  allowed: boolean,
) {
  return onlyHr(async () => {
    const actor = await getActor();
    return actionResult(() =>
      setPersonAccess(db, actor, personId, allowed === true),
    );
  });
}

/** People enables or blocks the Direction role. */
export async function setDirectionAccessAction(allowed: boolean) {
  return onlyHr(async () => {
    const actor = await getActor();
    return actionResult(() => setDirectionAccess(db, actor, allowed === true));
  });
}
