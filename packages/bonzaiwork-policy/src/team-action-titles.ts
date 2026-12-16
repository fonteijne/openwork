/**
 * The fixed title of the commit of an action on a project's shared layer without a card (delen-op-verzoek fase 6,
 * T6): never the text of the to-do or the note. The server writes the message as `${title}\n\nGedeeld via BonzaiWork\n`
 * (`@bonzaiwork/brains`, team-action.ts); the demo of the app shows the same titles. One place, because both depend on
 * this package. The keys are the kinds of action (`TeamActionKind`, team-action.ts).
 */
export const TEAM_ACTION_TITLES: { todo_done: string; todo_open: string; todo_shared: string; note_restored: string } = {
  todo_done: "Taak afgevinkt",
  todo_open: "Taak weer open",
  todo_shared: "Taak gedeeld",
  note_restored: "Notitie teruggezet",
};
