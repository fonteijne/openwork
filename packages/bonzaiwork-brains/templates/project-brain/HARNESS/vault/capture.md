# capture — get input in, frictionless

**CODE stage:** Capture. **Writes:** the shared project Inbox as distinct contribution files. Never a stock. Only capture content approved for repository-wide access; keep private intake in a personal brain.

## Contract

- Record what came in, where from, and when. Do not organize inline; that is `triage`.
- Every capture has `captured_from` and `created`.

## Steps

1. **Classify the input** — pick exactly one:

   | Input | Write | Template |
   |-------|-------|----------|
   | Idea, link, loose thought, or dated project update | a separate, uniquely named seed in `00 Inbox/`, then `triage` | `_system/templates/Seed.md` |
   | Meeting notes, transcript, email or document | separate seed with approved, minimal excerpt/reference; `triage` into the Registry route | `_system/templates/Seed.md` or typed template after review |
   | A concrete action | the project's approved task system, with checkable acceptance criteria | — |

2. **Resolve ownership before writing.** This repository is project-scoped. Seeds start unowned in `00 Inbox/`; triage routes them later. If the project hub does not exist, stop and use `project-create` after confirming the outcome. A populated owner link must resolve; never silently fall back because the hub is missing. Only material approved for repository-wide access may be captured here.
3. **Search before writing.** Grep the whole brain recursively for the title and key terms, including `status: archived`. If an existing note matches, append to it (streams) or hand over to `note-update` (stocks) instead.
4. **Fill the frontmatter** from the template. Set `summary` to one honest sentence, even if provisional.
5. **Meetings and external sources:** preserve attribution and a pointer to original evidence in the seed; only include quotations or excerpts after confirming they may be shared with every repository member. Triage into a meeting/source record only after suitability, ownership, and required attendee-profile visibility are confirmed.
6. **Evidence:** use the smallest excerpt or reference needed for triage. Before placing raw material in the shared repository, confirm copyright, confidentiality, personal-data, and retention requirements for the full member set. If uncertain, keep it in its original approved location and ask a maintainer.
7. **Run the validator** and fix any errors in the files you wrote.
8. **Report** the path(s) written and what still needs triage.

## Never

- Choose a project/area path by hand; use the Registry routing rules. Never duplicate a canonical record into another hub.
- Commit raw transcripts or recordings without first checking that their content and retention are approved for every repository member. Never delete the only raw evidence while `user_verified_on` is empty.
