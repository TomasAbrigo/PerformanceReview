// Drizzle- and server-free: the one rule of who may enter the app (#148).
import type { ActorContext } from "@/modules/actor/types";

export type AccessGrants = {
  /** The actor's person is on the allowlist. */
  personGranted: boolean;
  /** The Direction role is on the allowlist. */
  directionGranted: boolean;
};

/**
 * Allowlist: People (hr) always enters, so nobody locks People out; Direction
 * needs its role granted; anybody else needs their person granted.
 */
export function mayEnter(actor: ActorContext, grants: AccessGrants): boolean {
  if (actor.role === "hr") return true;
  if (actor.role === "direction") return grants.directionGranted;
  return actor.personId !== null && grants.personGranted;
}
