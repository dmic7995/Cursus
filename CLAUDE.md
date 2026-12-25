# CLAUDE.md — Cursus

Shared project rules are in `README.md`, `DESIGN.md` and `CONTEXT.md`.

<!-- skills:start (generated from .agents/skills/manifest.yml) -->
## Skills

This repo's skills are listed in `.agents/skills/manifest.yml`; Claude Code loads them from `.claude/skills/`, which points at `.agents/skills/`. Shared skills come from `dmic7995/ai-skills-library` and are installed by its `sync-to-mac.sh`.

**This repo's skills.** Use the one whose job matches; each says what it is not for.

- `cursus-library-map`: Map or verify Hugon library citations via tools/cursus_lib.py and gemini_library_mapper.py; check LIB counts. Do not use for UI styling, HTML edits, or Urbano recertification.
- `cursus-ui-verify`: Debug Cursus tracker UI, Logica/NatPhil big-tile toggles, iPad Safari taps, or run tools/verify_cursus.py and build_single.py. Do not use for citation mapping or other repos.
- `cursus-design-guard`: Apply Cursus gilt/Nocturne styling, tile motion, and #cx-veil transitions respecting DESIGN.md. Do not use for WCAG CLI audits, Tempus diagrams, or backend scripts. **Claude: only when Daniel names it.**

**Shared skills named for this repo:** `chicago-ish`, `axe-accessibility`.

**Order for every request except quick questions:**
0. Resolve the 3-layer Matryoshka packet first (see `~/ai-skills-library/AGENTS.md`): `python3 ~/ai-skills-library/tools/resolve_chain.py --repo . --model claude --task "<task>"`. It logs the route for the probe, so do it even when you expect no skill to fit. Skip it for quick questions. Say in one line which skill you use; if none fits, run `python3 ~/ai-skills-library/tools/route_log.py used <route id> none`. If the library isn't on this machine, say so and carry on.
1. This repo's own skill comes first when its job matches, and the repo's `DESIGN.md` (if any) overrides every skill on palette, fonts and tone.
2. For anything it doesn't cover, run `skill-router` (or `directives/00-ROUTER.md` in `ai-skills-library` for non-web tasks), which picks one shared skill to work under the local skill.
3. Finish page changes with `axe-accessibility`.

**UI, motion and interaction options:** use `ui-motion-catalog` only when Daniel asks or a pattern clearly fits. When two or more options fit, show its menu (saved config in `.agents/ui-motion.yml` if any, suggested preset, fitting IDs) and wait for his pick before coding.

**Limit:** load at most 5 skills in one session.

_After writing a skill or editing the manifest, regenerate this section and the Claude Code entries with `python3 ~/ai-skills-library/tools/wire_repo_skills.py .` from the repo root._

<!-- skills:end -->
