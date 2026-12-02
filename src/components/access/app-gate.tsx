import type { ReactNode } from "react";
import { currentActorMayEnter } from "@/modules/access/server";
import { AccessBlocked } from "./access-blocked";

/**
 * Admin Access (#148): the whole app sits behind the allowlist. A blocked
 * actor sees only "acceso bloqueado"; People always gets through.
 */
export async function AppGate({ children }: { children: ReactNode }) {
  if (await currentActorMayEnter()) return children;
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-6 lg:p-10">
      <AccessBlocked />
    </main>
  );
}
