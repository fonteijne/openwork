# session-close — close this session

**CODE stage:** Capture / Distill. **Writes:** only this session's own block, and `taken.md`.

## Steps

1. **Open** `01 Journal/YYYY-MM-DD.md`; create it from `_system/templates/Journal.md` if missing.
2. **Write or update only your own session block**, appended under `## Sessions`:

   ```markdown
   ### Session N — <title>
   <one-line summary>
   #### Done
   - <result, with links to notes changed>
   #### Notes
   - <open threads, follow-ups>
   ```

   Never edit another session's block or the *Day summary*.
3. **Tasks:** every open follow-up becomes a check line in `taken.md` (`- [ ] what @who 📅 YYYY-MM-DD`; no invented dates). A runtime that offers a task tool uses that instead of editing the file.
4. **Preferences:** a way of working you learned about the person is proposed, never written: in BonzaiWork with `voorkeur_voorstellen`; elsewhere, say it and wait for a yes. Only the person edits `USER.md`.
5. **Memory:** what you learned about people, projects or decisions goes through `capture` or `note-update`, with the session as source. Nothing new learned → write nothing.
6. **Report** the block written and the tasks added.
