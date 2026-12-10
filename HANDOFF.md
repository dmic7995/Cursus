# Dual-Model Handoff Queue (Gemini <-> Claude)

Use this file to pass tasks between **Gemini** and **Claude** on `dmic7995/Cursus` (`main`).

### Rules
1. Always read `CONTEXT.md` before making edits.
2. Never edit `Hugon_s_Cursus_Tracker.html` by hand (it is rebuilt by `.github/workflows/rebuild-backup.yml` / `tools/build_single.py`).
3. Keep every non-backup file under 500 KB and verify JSON/JS syntax before committing.
4. When you finish a task, check off `- [x]`, move it under **Completed** with the date and commit SHA, and push to `main`.
5. Once `.github/workflows/claude-handoff.yml` is activated (from `tools/claude-handoff.yml`) and either `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` is added to repository Secrets, pushing an unchecked `- [ ]` item under **Pending for Claude** automatically triggers Claude Code via GitHub Actions.

---

## Pending for Claude


## Pending for Gemini

<!-- Add tasks for Gemini below as unchecked items:
- [ ] **Short title** — Clear instructions, target files, and acceptance criteria.
-->

## Completed

- [x] **Activate Claude Handoff GitHub Action** (2026-12-10) — moved to `.github/workflows/claude-handoff.yml` in PR `claude/activate-handoff-workflow`; it runs only after merge, on pushes to `main` that touch HANDOFF.md, and needs `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` in repository secrets.
- [x] **Initialize dual-model handoff convention** (2026-11-28) — Added `HANDOFF.md` and staged workflow template in `tools/claude-handoff.yml`.
