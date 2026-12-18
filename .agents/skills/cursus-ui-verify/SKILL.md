---
name: cursus-ui-verify
description: "Debug Cursus tracker UI, Logica/NatPhil big-tile toggles, iPad Safari taps, or run tools/verify_cursus.py and build_single.py. Do not use for citation mapping or other repos."
---
# Cursus UI Debugging & Verification

Use for functional bugfixes across `index.html`, `pages/`, Logica/Philosophia Naturalis big-tile toggles, touch/iPad Safari behavior, and single-file rebuilds.

## Required Checks Before Editing
- Read `CONTEXT.md` (especially regression rules, e.g., `nativeToggling` guard, deferred title close, connected DOM lookup, and `MutationObserver` queue handling).
- Make surgical edits to the target handler; do not refactor unrelated panes.

## Verification Gate (Mandatory)
1. Run `python3 tools/verify_cursus.py` after every UI or JS edit. Do not commit on failure.
2. When modifying split tracker files or shared scripts, verify rebuild compatibility with `tools/build_single.py` / `tools/split_cursus.py` (note: GitHub Actions rebuilds `Hugon_s_Cursus_Tracker.html`).
3. Confirm both desktop clicks and touch-screen tap paths (open, close, title tap, Prev/Next) when touching toggle listeners.

## Guardrails
- Do NOT change color palettes, gilt borders, or motion easing curves unless asked (use `cursus-design-guard`).
- Do NOT modify `data/` library citation mappings during UI fixes.
