# capture — get input in, frictionless

**CODE stage:** Capture. **Writes:** `00 Inbox/`, the shared daily journal, and Registry-routed meeting/source streams. Never a stock.

## Contract

- Record what came in, where from, and when. Do not organize inline; that is `triage`.
- Every capture has `captured_from` and `created`.

## Steps

1. **Classify the input** — pick exactly one:

   | Input | Write | Template |
   |-------|-------|----------|
   | Idea, link, loose thought | `00 Inbox/<Title>.md` | `_system/templates/Seed.md` |
   | A meeting (notes or transcript) | Owner's `Resources/Meetings/`; otherwise `01 Journal/Meetings/` | `_system/templates/Meeting.md` |
   | Email, thread, document worth preserving | Owner's `Resources/Sources/`; otherwise `02 Sources/` | `_system/templates/Source.md` |
   | Something that happened today | own session block in `01 Journal/YYYY-MM-DD.md` | `_system/templates/Journal.md` if the day file is missing |
   | A concrete action | check line in `taken.md` (`- [ ] what @who 📅 YYYY-MM-DD`) | — |

2. **Resolve ownership before writing.** If the event/evidence primarily serves a project, set `primary_project` and use that hub's `Resources/Meetings/` or `Resources/Sources/`. Otherwise, if it belongs to an area, set `area` and use the area's matching folder. Project ownership wins when both are set. If neither applies, use the shared fallback shown above. A populated owner link must resolve; never silently fall back because the hub is missing.
3. **Search before writing.** Grep the whole brain recursively for the title and key terms, including `status: archived`. If an existing note matches, append to it (streams) or hand over to `note-update` (stocks) instead.
4. **Fill the frontmatter** from the template. Set `summary` to one honest sentence, even if provisional.
5. **Meetings:**
   - Quote the transcript for every claim, with speaker and timestamp.
   - List decisions in the *Decisions* table with a quote. Do not write ADRs here; `review` or `record-decision` does that.
   - Move every action item to `taken.md` as a check line and link it.
   - Link attendees to `31 People/`; create missing people with `note-create`.
   - Set `agent_verified_on` after checking each claim against the transcript. Leave `user_verified_on` empty; only the person fills it.
6. **Sources:** preserve the relevant passages verbatim with channel, date and sender. Set `source_ref` (and `source_hash` when the raw file is kept).
7. **Run the validator** and fix any errors in the files you wrote.
8. **Report** the path(s) written and what still needs triage.

## Never

- Choose a project/area path by hand; use the Registry routing rules. Never duplicate a canonical record into another hub.
- Delete the raw transcript or recording while `user_verified_on` is empty.
