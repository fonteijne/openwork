# session-close — close this session

**CODE stage:** Capture / Distill. **Writes:** only this session's own block.

## Steps

1. **Lock** the day file with the runtime's journal lock, if one exists. Never create or remove a lock by hand.
2. **Open** `01 Journal/YYYY-MM-DD.md`; create it from `_system/templates/Journal.md` if missing.
3. **Write or update only your own session block**, inserted directly above `## Time log`:

   ```markdown
   ### Session N — <title>
   <one-line summary>
   #### Done
   - <result, with links to notes changed>
   #### Notes
   - <open threads, follow-ups>
   ```

   Never edit another session's block or the *Day summary*.
4. **Time:** close this session's time entry via the time CLI. Never edit the *Time log* table by hand.
5. **Tasks:** every open follow-up becomes a task via the task CLI, with checkable acceptance criteria.
6. **Memory:** write one line to operational memory per correction learned (how to work). Strategic context goes to strategic memory only if it helps a session without vault access. Nothing new learned → write nothing.
7. **Release** the lock and report the block written.
