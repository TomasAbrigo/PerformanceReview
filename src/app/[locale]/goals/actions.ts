"use server";

import { db } from "@/db/client";
import { actionResult } from "@/lib/action-result";
import { enteringActor } from "@/modules/access/server";
import {
  addMilestone,
  createGoal,
  setMilestoneDone,
  setProgress,
  setStatus,
  updateGoal,
} from "@/modules/goals/write";

/**
 * Goal writes. Each action reads the actor from the cookie and the module
 * re-checks `canEditGoal` (owner, current manager or People), so a button
 * hidden in the UI is never the only guard. Inputs come from forms: the
 * module validates them and answers with field issues.
 */

export async function createGoalAction(input: unknown) {
  return actionResult(async () => createGoal(db, await enteringActor(), input));
}

export async function updateGoalAction(goalId: string, input: unknown) {
  return actionResult(async () =>
    updateGoal(db, await enteringActor(), goalId, input),
  );
}

export async function setProgressAction(goalId: string, percent: unknown) {
  return actionResult(async () =>
    setProgress(db, await enteringActor(), goalId, percent),
  );
}

export async function setStatusAction(goalId: string, status: unknown) {
  return actionResult(async () =>
    setStatus(db, await enteringActor(), goalId, status),
  );
}

export async function addMilestoneAction(goalId: string, title: string) {
  return actionResult(async () =>
    addMilestone(db, await enteringActor(), goalId, { title }),
  );
}

export async function setMilestoneDoneAction(
  milestoneId: string,
  done: boolean,
) {
  return actionResult(async () =>
    setMilestoneDone(db, await enteringActor(), milestoneId, done),
  );
}
