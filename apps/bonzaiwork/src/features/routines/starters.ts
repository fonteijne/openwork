import type { RoutineInput, RoutineSchedule } from "~/backend/types";
import { copy } from "~/copy";
import { localTimezone, WEEKDAYS } from "~/lib/schedule";

export type StarterRoutine = { id: string; name: string; prompt: string; schedule: RoutineSchedule };

/** Three starter routines for the empty state (brief §8); each opens the editor prefilled. */
export function starterRoutines(): StarterRoutine[] {
  const timezone = localTimezone();
  return [
    {
      id: "week",
      ...copy.starters.routines.week,
      schedule: { kind: "weekly", timezone, daysOfWeek: [1], hour: 8, minute: 30 },
    },
    {
      id: "files",
      ...copy.starters.routines.files,
      schedule: { kind: "weekly", timezone, daysOfWeek: WEEKDAYS, hour: 9, minute: 0 },
    },
    {
      id: "closing",
      ...copy.starters.routines.closing,
      schedule: { kind: "weekly", timezone, daysOfWeek: [5], hour: 16, minute: 0 },
    },
  ];
}

export function starterTemplate(starter: StarterRoutine): Partial<RoutineInput> {
  return { name: starter.name, prompt: starter.prompt, schedule: starter.schedule };
}
