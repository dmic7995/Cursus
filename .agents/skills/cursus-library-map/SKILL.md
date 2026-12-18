---
name: cursus-library-map
description: "Map or verify Hugon library citations via tools/cursus_lib.py and gemini_library_mapper.py; check LIB counts. Do not use for UI styling, HTML edits, or Urbano recertification."
---
# Cursus Library Referencing

Use for mapping, checking, or updating Hugon treatise citations in `dmic7995/Cursus`.

## Source of Truth
- Read `LIBRARY-REFERENCING.txt` before modifying citation mappings or `LIB` data structures.
- Run commands from the repo root using `~/cursus-venv` when executing locally on macOS.

## Workflow
1. Inspect existing mappings via `tools/cursus_lib.py` (or `tools/library_mapper/` for batch work).
2. For Gemini-driven mapping passes, use `tools/gemini_library_mapper.py` rather than editing `LIB` JSON inline.
3. Cross-check every added quote verbatim against its cited source file and section/paragraph.
4. Keep single-file rebuilds out of mapping commits unless explicitly requested.

## Guardrails
- Do NOT edit `index.html`, CSS transitions, or `DESIGN.md` tokens during a mapping pass.
- Do NOT run Urbano 1926 recertification checks here (belongs in `dmic7995/Tempus-et-Relativitas`).
